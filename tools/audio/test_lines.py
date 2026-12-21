import json
import os
import tempfile
import unittest

from lines import todo, wanted

VERSE = {"id": "v-1", "metre": "anushtubh", "lines": [{"printed": "ka"}, {"printed": "kha"}]}


def made(text, result="pass"):
    return {"text": text, "seed": 60, "screen": {"result": result, "score": 1}}


class Lines(unittest.TestCase):
    def setUp(self):
        with tempfile.TemporaryDirectory() as folder:
            os.mkdir(f"{folder}/audio")
            for name, data in {"a.json": {"verses": [VERSE]}, "audio/clips.json": [VERSE]}.items():
                with open(f"{folder}/{name}", "w") as f:
                    json.dump(data, f)
            self.jobs = wanted(folder)

    def ids(self, *args, **kw):
        return [j["id"] for j in todo(self.jobs, *args, **kw)]

    def test_one_job_for_each_line(self):
        self.assertEqual(list(self.jobs), ["v-1-1", "v-1-2"])
        self.assertEqual(self.jobs["v-1-2"]["extra"], {"verse": "v-1", "line": 1})

    def test_finished_lines_are_skipped_and_changed_ones_are_not(self):
        self.assertEqual(self.ids({"v-1-1": made("ka"), "v-1-2": made("old")}), ["v-1-2"])

    def test_held_lines_wait(self):
        self.assertEqual(self.ids({}, {"v-1-1"}), ["v-1-2"])
        self.assertEqual(self.ids({}, {"v-1"}), [])

    def test_failed_clips_are_remade_only_when_asked(self):
        index = {"v-1-1": made("ka", "mismatch"), "v-1-2": made("kha")}
        self.assertEqual(self.ids(index), [])
        self.assertEqual(self.ids(index, retry=True), ["v-1-1"])


if __name__ == "__main__":
    unittest.main()
