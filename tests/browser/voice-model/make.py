"""Makes tiny stand-ins for the three models of the computer voice. They sing one steady note.

From the top of the repository: uv run --with onnx==1.19.1 --with numpy tests/browser/voice-model/make.py
"""
from pathlib import Path

import numpy as np
from onnx import TensorProto, checker, helper, numpy_helper, save

FOLDER = Path(__file__).parent
FLOAT, INT64 = TensorProto.FLOAT, TensorProto.INT64
info, node = helper.make_tensor_value_info, helper.make_node


def constant(name, value, kind=np.int64):
    return numpy_helper.from_array(np.array(value, dtype=kind), name)


def write(name, nodes, inputs, outputs, constants):
    graph = helper.make_graph(nodes, name, inputs, outputs, constants)
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid('', 17)], producer_name='shloka-path-tests')
    model.ir_version = 8
    checker.check_model(model, full_check=True)
    save(model, FOLDER / f'{name}.onnx')


def zeros(output, *sizes):
    """Zeros of these sizes, where 'frames' is the length of the text."""
    return [
        node('Concat', list(sizes), [f'{output}_shape'], axis=0),
        node('ConstantOfShape', [f'{output}_shape'], [output], value=helper.make_tensor('zero', FLOAT, [1], [0.0])),
    ]


write(
    'reader',
    [
        node('Shape', ['text_in'], ['frames'], start=1, end=2),
        *zeros('static_bias', 'two', 'frames', 'width'),
        *zeros('rope_cos', 'one', 'frames', 'turn'),
        *zeros('rope_sin', 'one', 'frames', 'turn'),
    ],
    [info('cond_mel', FLOAT, [1, 'd', 100]), info('text_in', INT64, [1, 'd'])],
    [info('static_bias', FLOAT, [2, 'd', 1024]), info('rope_cos', FLOAT, [1, 'd', 64]), info('rope_sin', FLOAT, [1, 'd', 64])],
    [constant('one', [1]), constant('two', [2]), constant('width', [1024]), constant('turn', [64])],
)

write(
    'painter',
    [node('Mul', ['x', 'none'], ['v_out'])],
    [
        info('x', FLOAT, ['b', 'd', 100]),
        info('static_bias', FLOAT, ['b', 'd', 1024]),
        info('t', FLOAT, ['b']),
        info('rope_cos', FLOAT, [1, 'd', 64]),
        info('rope_sin', FLOAT, [1, 'd', 64]),
    ],
    [info('v_out', FLOAT, ['b', 'd', 100])],
    [constant('none', 0, np.float32)],
)

write(
    'singer',
    [
        node('Shape', ['mel'], ['frames'], start=2, end=3),
        node('Mul', ['frames', 'hop'], ['samples']),
        node('Squeeze', ['samples', 'first'], ['count']),
        node('Range', ['begin', 'count', 'step'], ['places']),
        node('Cast', ['places'], ['times'], to=FLOAT),
        node('Mul', ['times', 'pitch'], ['turns']),
        node('Sin', ['turns'], ['wave']),
        node('Mul', ['wave', 'loudness'], ['quiet']),
        node('Unsqueeze', ['quiet', 'first'], ['wav']),
    ],
    [info('mel', FLOAT, [1, 100, 'n'])],
    [info('wav', FLOAT, [1, 'samples_out'])],
    [
        constant('hop', [256]),
        constant('first', [0]),
        constant('begin', 0),
        constant('step', 1),
        constant('pitch', 2 * np.pi * 220 / 24000, np.float32),
        constant('loudness', 0.2, np.float32),
    ],
)
