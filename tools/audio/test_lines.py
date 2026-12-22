import json
import os
import tempfile
import unittest

from lines import book_verses, todo, wanted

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

    def test_failed_clips_are_remade_only_when_asked(self):
        index = {"v-1-1": made("ka", "mismatch"), "v-1-2": made("kha")}
        self.assertEqual(self.ids(index), [])
        self.assertEqual(self.ids(index, retry=True), ["v-1-1"])

    def test_verses_of_a_long_book_have_lasting_names(self):
        with tempfile.TemporaryDirectory() as folder:
            os.makedirs(f"{folder}/books/b/1")
            with open(f"{folder}/books/b/book.json", "w") as f:
                json.dump({"divisions": [{"id": "1", "chapters": [{"id": "3"}]}]}, f)
            with open(f"{folder}/books/b/1/3.txt", "w") as f:
                f.write("1\n@ speaker\nka\nkha\n= A meaning\n+ ka kha\n\nga\n\n> gha\n\n2-3\nca\n\n> iti\n")
            found = {v["id"]: [x["printed"] for x in v["lines"]] for v in book_verses(folder, "b", ["1"])}
        self.assertEqual(found, {"b-3-1": ["ka", "kha"], "b-3-1-after": ["ga"], "b-3-2-3": ["ca"], "b-3-end": ["iti"]})


if __name__ == "__main__":
    unittest.main()
