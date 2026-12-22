import unittest

from screen import compare, normalise, rescreen

LINE = "rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ"


class Screen(unittest.TestCase):
    def test_scripts_agree(self):
        self.assertEqual(normalise(LINE), normalise("रथाङ्गपाणिरक्षोभ्यः सर्वप्रहरणायुधः"))

    def test_spellings_that_sound_alike(self):
        self.assertEqual(normalise("saṃkarṣaṇaḥ"), normalise("saṅkarṣaṇaḥ"))
        self.assertEqual(normalise("rāmaḥ"), normalise("rāmaha"))
        self.assertEqual(normalise("viṣṇuḥ sarvaḥ"), normalise("viṣṇussarvaḥ"))
        self.assertEqual(normalise("devaṃ"), normalise("devam"))
        self.assertEqual(normalise("oṃ nama iti"), normalise("ओम् नम इति"))

    def test_slips_in_writing_are_not_mistakes(self):
        self.assertEqual(normalise("धर्म गुब््धर्मकृृद्धर्मी"), normalise("dharmagubdharmakṛddharmī"))
        self.assertEqual(normalise("किञ जपन्"), normalise("kiṃ japan"))
        self.assertEqual(normalise("क्षेत्रज्ञ एव"), normalise("kṣetrajña eva"))

    def test_an_extra_vowel_still_fails(self):
        self.assertEqual(compare("sthāvarasthāṇuḥ pramāṇaṃ", "स्थावर सथाणुः प्रमाणं")["problems"][-1], "syllables")

    def test_judging_again_keeps_a_pause(self):
        self.assertEqual(rescreen(LINE, {"heard": LINE, "problems": ["pause"]})["result"], "mismatch")

    def test_correct_line_passes(self):
        self.assertEqual(compare(LINE, LINE)["result"], "pass")

    def test_dropped_syllable_fails(self):
        self.assertEqual(compare(LINE, LINE.replace("thāṅ", ""))["problems"][-1], "syllables")

    def test_vowel_length_lowers_the_score(self):
        self.assertLess(compare(LINE, LINE.replace("pāṇi", "paṇi"))["score"], 1)

    def test_a_dropped_om_is_told_apart_from_other_mistakes(self):
        line = "oṃ saha nāvavatu saha nau bhunaktu"
        self.assertEqual(compare(line, "सहनाववतु सहनौ भुनक्तु")["problems"], ["om"])
        self.assertEqual(compare(line, "सहनाववतु सहनौ भुनक्तु")["result"], "mismatch")
        self.assertEqual(compare("oṃ nama iti", "ओ नम इति")["problems"], ["om"])
        self.assertIn("syllables", compare(line, "सहनावतु सहनौ भुनक्तु")["problems"])
        self.assertIn("syllables", compare("oṃ śāntiḥ śāntiḥ śāntiḥ", "ओ शिः शान्तिः शान्तिः")["problems"])
        self.assertNotEqual(compare("oṃ asya śrīśivarakṣāstotramahāmantrasya", "ओस्य श्रीशिवरक्षा स्तोत्र महामन्त्रस्य")["problems"], ["om"])

    def test_a_breath_is_allowed_only_in_a_long_line(self):
        self.assertEqual(compare(LINE + " " + LINE + " " + LINE, LINE + LINE + LINE, pause=0.6)["result"], "pass")
        self.assertEqual(compare(LINE + " " + LINE + " " + LINE, LINE + LINE + LINE, pause=0.8)["problems"], ["pause"])
        self.assertEqual(compare(LINE, LINE, pause=0.6)["problems"], ["pause"])

    def test_long_pause_fails(self):
        self.assertEqual(compare(LINE, LINE, pause=0.8)["problems"], ["pause"])

    def test_empty_transcript_fails(self):
        self.assertEqual(compare(LINE, "")["result"], "mismatch")


if __name__ == "__main__":
    unittest.main()
