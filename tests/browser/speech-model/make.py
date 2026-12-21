"""Makes the tiny stand-in for the listening model.

From the top of the repository: uv run --with onnx==1.19.1 --with numpy tests/browser/speech-model/make.py

Sound is read in blocks of 640 samples (40 ms). A block whose samples are all v/1000 gives a strong
score to token v, so a test can "say" any tokens it likes. Silence is the blank token.
"""
import json
from pathlib import Path

import numpy as np
from onnx import TensorProto, checker, helper, numpy_helper, save

FOLDER = Path(__file__).parent
FLOAT, INT64 = TensorProto.FLOAT, TensorProto.INT64
BLOCK, CLASSES = 640, 257


def constant(name, value, kind=np.int64):
    return numpy_helper.from_array(np.array(value, dtype=kind), name)


def write(name, nodes, inputs, outputs, constants):
    graph = helper.make_graph(nodes, name, inputs, outputs, constants)
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid('', 17)], producer_name='shloka-path-tests')
    model.ir_version = 8
    checker.check_model(model, full_check=True)
    save(model, FOLDER / f'{name}.onnx')


info = helper.make_tensor_value_info
node = helper.make_node

# One sample from the middle of each block is enough, because a block has a single value.
write(
    'preprocessor',
    [
        node('Slice', ['audio_signal', 'middle', 'length', 'one', 'block'], ['samples']),
        node('Unsqueeze', ['samples', 'one'], ['features']),
        node('Shape', ['samples'], ['feature_lengths'], start=1, end=2),
    ],
    [info('audio_signal', FLOAT, [1, 'samples']), info('length', INT64, [1])],
    [info('features', FLOAT, [1, 1, 'frames']), info('feature_lengths', INT64, [1])],
    [constant('middle', [BLOCK // 2]), constant('one', [1]), constant('block', [BLOCK])],
)

write(
    'model',
    [
        node('Slice', ['audio_signal', 'zero', 'length', 'last'], ['inside']),
        node('Squeeze', ['inside', 'one'], ['values']),
        node('Mul', ['values', 'thousand'], ['scaled']),
        node('Round', ['scaled'], ['rounded']),
        node('Clip', ['rounded', 'lowest', 'highest'], ['clipped']),
        node('Cast', ['clipped'], ['tokens'], to=INT64),
        node('OneHot', ['tokens', 'classes', 'scores'], ['logits'], axis=-1),
    ],
    [info('audio_signal', FLOAT, [1, 1, 'frames']), info('length', INT64, [1])],
    [info('logits', FLOAT, [1, 'out_frames', CLASSES])],
    [
        constant('zero', [0]),
        constant('one', [1]),
        constant('last', [2]),
        constant('thousand', 1000, np.float32),
        constant('lowest', 0, np.float32),
        constant('highest', CLASSES - 1, np.float32),
        constant('classes', CLASSES),
        constant('scores', [-6, 12], np.float32),
    ],
)

signs = [chr(code) for code in (*range(0x0901, 0x0915), *range(0x0915, 0x093A), *range(0x093C, 0x094E), 0x0950, *range(0x0960, 0x0966))]
vocab = ['<blank>', '<unk>', '▁', *signs]
vocab += [f'<filler {index}>' for index in range(len(vocab), CLASSES)]
(FOLDER / 'sanskrit_vocab.json').write_text(json.dumps(vocab, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
