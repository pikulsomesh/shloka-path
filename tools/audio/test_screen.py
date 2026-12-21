import unittest

from screen import compare, normalise

LINE = "rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ"


class Screen(unittest.TestCase):
    def test_scripts_agree(self):
        self.assertEqual(normalise(LINE), normalise("रथाङ्गपाणिरक्षोभ्यः सर्वप्रहरणायुधः"))

    def test_spellings_that_sound_alike(self):
        self.assertEqual(normalise("saṃkarṣaṇaḥ"), normalise("saṅkarṣaṇaḥ"))
        self.assertEqual(normalise("rāmaḥ"), normalise("rāmaha"))
        self.assertEqual(normalise("viṣṇuḥ sarvaḥ"), normalise("viṣṇussarvaḥ"))
        self.assertEqual(normalise("devaṃ"), normalise("devam"))

    def test_correct_line_passes(self):
        self.assertEqual(compare(LINE, LINE)["result"], "pass")

    def test_dropped_syllable_fails(self):
        self.assertEqual(compare(LINE, LINE.replace("thāṅ", ""))["problems"][-1], "syllables")

    def test_vowel_length_lowers_the_score(self):
        self.assertLess(compare(LINE, LINE.replace("pāṇi", "paṇi"))["score"], 1)

    def test_long_pause_fails(self):
        self.assertEqual(compare(LINE, LINE, pause=0.8)["problems"], ["pause"])

    def test_empty_transcript_fails(self):
        self.assertEqual(compare(LINE, "")["result"], "mismatch")


if __name__ == "__main__":
    unittest.main()
