# Credits and sources

Inspired by Vāgbodhinī. Voice by Vāgdhenu. Both by Prof. Prathosh A P, Indian Institute of Science, Bengaluru.

No code from Vāgbodhinī is used here. No audio has been published yet.

| What | Source | Licence |
|---|---|---|
| Verses, names, English meanings, commentary | [pbommidi/vishnu-sahasra-namam](https://github.com/pbommidi/vishnu-sahasra-namam), commit `ce9541a4`. Its Sanskrit text derives from Sanskrit Wikisource | CC BY-SA 4.0 |
| English commentary, and the Vyākhyā notes printed after it | R. Ananthakrishna Sastry, *The Vishnu Sahasranama with the Bhashya of Sri Sankaracharya*, second edition, 1927, transcribed by [Ambuda](https://ambuda.org/) volunteers. Sastry says that the Vyākhyā quotes mostly from Parāśara Bhaṭṭar | Public domain in the US. Unconfirmed in India, because the translator's year of death is not known |
| Explanations of verses and names, and the meanings of whole name verses (`content/meanings/en`) | Written by Claude in December 2026. Those of the thousand names follow the 1927 commentary above. No modern translation was used, and no person has checked them | CC BY-SA 4.0, like the rest of the text |
| Meanings in Hindi, Odia, Bengali, Gujarati, Kannada, Malayalam, Tamil and Telugu (`content/meanings/<language>`) | Translated by Claude in December 2026 from the English in this app, not from a published translation. Not checked by a reader of any of these languages yet | CC BY-SA 4.0 |
| Menus, buttons, help and the Ekadashi guide in Hindi and Odia (`content/labels`) | Translated by Claude in December 2026 from the English in this app. Not checked by a reader of either language yet | CC BY-SA 4.0 |
| Name derivations, used as evidence for word breaks | [tbdasap/vyutpatti](https://github.com/tbdasap/vyutpatti), commit `fec7f1cf` | MIT |
| Reading order and wording, for comparison only | [Prapatti PDF](https://www.prapatti.com/slokas/english/vishnusahasranaamam.pdf), prepared by Sunder Kidāmbi | No licence note, so the file is not published here |
| Speech recognition on the hidden trial page only | [Su-śrotā](https://huggingface.co/prathoshap/sushrota-sanskrit-asr) by Prof. Prathosh A P. [Browser version](https://huggingface.co/gnumanth/sushrota-sanskrit-asr-onnx) by gnumanth, revision `d320b7aa`. The browser downloads it from Hugging Face, and it is not in this repository | No clear licence on the original. The browser version is labelled Apache-2.0 by its converter. Private testing only until Prof. Prathosh agrees |
| Code that loads the speech model | Adapted from [Vākya](https://github.com/CharanNampally/VAKYA) by Charan Nampally | MIT, in `app/coach/LICENSE-vakya.txt` |
| ONNX Runtime Web | Microsoft | MIT |
| Bhagavad Gītā, chapters 12 and 15: Sanskrit only | [gita/gita](https://github.com/gita/gita), commit `c6fce395` | Unlicense (public domain). Its translations, commentaries, word meanings and Roman spelling are not used, because named modern authors hold rights in some of them |
| Bhagavad Gītā: word breaks and English meanings | Written for this app by Claude. Not checked by a person yet | CC BY-SA 4.0 |
| Lalitā Sahasranāma, name verses, opening story and meditation verse | [Sanskrit Wikisource](https://sa.wikisource.org/wiki/श्री_ललितासहस्रनामस्तोत्रम्), revision 38076, with its spelling corrected. See [variants-lsn.md](variants-lsn.md) | CC BY-SA 4.0 |
| Lalitā Sahasranāma, closing verses | The 1985 Tirupati edition, [as scanned on Sanskrit Wikisource](https://sa.wikisource.org/wiki/पृष्ठम्:श्रीललितासहस्रनाम.pdf/३३६), pages 336 to 388, with damaged words restored and marked. See [variants-short-hymns.md](variants-short-hymns.md) | CC BY-SA 4.0 |
| Lalitā Sahasranāma, division into names and doubtful spellings, for comparison | Bhāskararāya's *Saubhāgyabhāskara*, 1985 Tirupati edition, [as scanned on Sanskrit Wikisource](https://sa.wikisource.org/wiki/श्रीललितासहस्रनाम_(सौभाग्यभास्करभाष्यम्)). None of its text is copied here | CC BY-SA 4.0 on Wikisource |
| Lalitā Sahasranāma, word breaks and English meanings | Written by Claude for this project, not taken from a translation, and not yet checked by a person | CC BY-SA 4.0 |
| Speech recognition on the hidden trial page only | [Su-śrotā](https://huggingface.co/prathoshap/sushrota-sanskrit-asr) by Prof. Prathosh A P. [Browser version](https://huggingface.co/gnumanth/sushrota-sanskrit-asr-onnx) by gnumanth, revision `d320b7aa`. The browser downloads it from Hugging Face, and it is not in this repository | No clear licence on the original. The browser version is labelled Apache-2.0 by its converter. Private testing only until Prof. Prathosh agrees |
| Code that loads the speech model | Adapted from [Vākya](https://github.com/CharanNampally/VAKYA) by Charan Nampally | MIT, in `app/coach/LICENSE-vakya.txt` |
| ONNX Runtime Web | Microsoft | MIT |
| Positions of the sun and moon, for the Ekadashi and festival dates and the birth star | [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross. The app loads it to work out birth stars, and dates for cities other than Dallas | MIT |
| Cities, with their positions and time zones | [GeoNames](https://www.geonames.org/), table of March 2023 taken from the npm package `cities-15000-structured` 1.0.1. Shortened by us | CC BY 4.0 |
| Closing stotrams | Traditional. Typed from the Prapatti PDF, and compared with V. Sadagopan's AV086 and AV089 (kept in [vishvAsa/puranam_vaishnavam](https://github.com/vishvAsa/puranam_vaishnavam), commit `488e6b6e`), [stotrasamhita/stotra-sangrahah](https://github.com/stotrasamhita/stotra-sangrahah), commit `14617e66`, and pbommidi/vishnu-sahasra-namam | The Sanskrit is traditional. The first two sources carry no licence note, so they were used for comparison only |
| Venkatesha Suprabhatam | Traditional, by Prativādibhayaṅkara Aṇṇan (15th century). Wording settled by comparing five public copies: four kept in [vishvAsa/puranam_vaishnavam](https://github.com/vishvAsa/puranam_vaishnavam), commit `488e6b6e`, and one in [stotrasamhita/stotra-sangrahah](https://github.com/stotrasamhita/stotra-sangrahah), commit `14617e66`. See [the differences](variants-venkatesha-suprabhatam.md) | The Sanskrit is traditional. The copies carry no licence note, so they were used for comparison only, and nothing was taken from their translations or notes |
| Short hymns: Veṅkaṭeśa Stotram, Prapatti and Maṅgalāśāsanam, Acyutāṣṭakam, Madhurāṣṭakam | Sanskrit Wikisource, revisions 47069, 47067, 47068, 369168 and 415340, with spelling corrected and compared with other public copies. See [the differences](variants-short-hymns.md) | CC BY-SA 4.0. The other copies carry no licence note, so they were used for comparison only |
| Jagannāthāṣṭakam | Traditional. Wording settled by comparing six public copies. See [the differences](variants-short-hymns.md) | The Sanskrit is traditional. The copies carry no licence note, so they were used for comparison only |
| Padma Purāṇa, Uttara Khaṇḍa, chapter 40 | [Sanskrit Wikisource](https://sa.wikisource.org/w/index.php?oldid=336363), revision 336363, added by user Puranastudy. The page does not name the printed edition it was typed from. Spelling was made regular, and a changed word keeps the source's reading beside it. Breaks and meanings are ours | CC BY-SA 4.0 |
| Customs and stories in the Ekadashi guide | Retold from P. V. Kane, *History of Dharmaśāstra*, volume 5; N. A. Deshpande's translation of the Padma Purāṇa and the Nārada and Skanda Purāṇas on wisdomlib.org; and the pages linked in the guide | Used as sources only. No text of the translations is copied. The two Sanskrit verses are traditional |
| Prayers for the day | Traditional. Prayer 7 is from [gita/gita](https://github.com/gita/gita). The rest were compared across public copies, listed with [the differences](variants-prayers.md) | The Sanskrit is traditional. Copies without a licence note were used for comparison only. Breaks and meanings, written by Claude and not checked by a person yet: CC BY-SA 4.0 |
| The bell in quiet sitting | Worked out in the app from pure notes (`app/japa/bell.ts`). No recording is used | MIT, like the rest of the code |
| Gentium Plus | SIL International | SIL Open Font License 1.1 |
| Tiro Devanagari Sanskrit, Tiro Bangla, Tiro Kannada, Tiro Tamil, Tiro Telugu | Tiro Typeworks | SIL Open Font License 1.1 |
| Noto Serif Gujarati, Noto Serif Oriya | The Noto Project | SIL Open Font License 1.1 |
| Gayathri | Swathanthra Malayalam Computing | SIL Open Font License 1.1 |

Nothing here is taken from sanskritdocuments.org.
