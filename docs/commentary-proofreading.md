# Proofreading the commentary and meanings

The English commentary and most meanings come from a machine scan of R. Ananthakrishna Sastry's 1927 translation. Every entry was read once by Claude, and each proposed correction was then read a second time. **No person has checked this work, and nobody has compared it with the printed book.** Please treat the text as unreviewed.

- **490 corrections**, in [`content/corrections/sastry.json`](../content/corrections/sastry.json). Each one has the old words, the new words and a reason.
- **133 uncertain places**, listed below in the words of the scan. The doubtful part is left unchanged.

## What was corrected

| Kind | Count | Examples |
|---|---|---|
| Stray matter: page numbers, footnote marks, cross-reference numbers, running heads | 150 | "41 Or whose" |
| Quotation marks, brackets and stops | 140 | "Krishna' means" |
| Misread letters and words | 104 | "bandsome", "gacrifice" |
| Passages under the wrong name, and footnotes run into the text | 49 | the "holy sound" passage, moved from 44 to 42 |
| Garbled marks on Sanskrit words | 47 | "Lakshmt" for "Lakshmī" |

The old-fashioned English, the translator's spellings and the scripture references are left as they are. The scan often reads a printed ū as "a" or "t", so "Sarya" and "Vythas" are corrected to "Sūrya" and "Vyūhas".

## Short meanings we replaced

Ten of the book's short meanings do not fit the Sanskrit word, are easily misread, or have a spelling slip: names 64, 121, 139, 398, 436, 443, 607, 844, 882 and 898. The app shows our own words there. The book's words and the reasons are in [`content/sources/vsn-name-meaning-edits.json`](../content/sources/vsn-name-meaning-edits.json). They are unreviewed.

## Left out of the commentary

These were printed in the book but are not commentary on a name.

- **Footnotes on how the names are counted**, at 124, 209, 217, 239, 275, 359, 396, 493, 514, 531, 557, 574, 612, 662, 820, 879, 886 and 899. They record that other editions join or divide a name differently.
- **The translator's own footnotes:** on the prayers before the names (1), on the Vyakhya and its author (1, 2 and 7), on the charka movement (784) and on the copyist of a manuscript (verse 121).
- **Endings such as "Thus ends the first hundred"**, and the Sanskrit text of the opening verses, which the scan had attached to name 1000.

## Questions about the whole text

- **Notes marked "Ka."** come from an anonymous verse commentary, not from Shankara. They are inside the Shankara text at 77, 101, 105, 187, 212, 367, 397, 510, 512 and 936, because the book prints them there.
- **"S'"** (S'astra, S'akti) appears throughout. It probably stands for a printed Ś. It is left as scanned.
- **A colon or dash** seems to be lost in many glosses, as in "Men children of Manu".
- **Dashes** are scanned as hyphens throughout.

A scan of the 1927 printing would settle most of what follows.

## Uncertain places

"Verse" numbers are those of the critical edition of the Mahabharata, 13.135.

| Where | Words in doubt | Question |
|---|---|---|
| Commentary 1 | the heart of all the wise man knowing | A stop is missing after "all": likely "of all; the wise man" or "of all. The wise man". |
| Commentary 1 | O Son of Kunti; am the radiance | "I" may have been dropped: "I am the radiance". |
| Commentary 1 | But O, father! be not angry-I know | The scan gives every dash as a tight hyphen (also "thus-", "conclusion-that"); a printed dash is likely. |
| Commentary 1 | for his Guru as of God | Possibly "as for God"; no evidence in the scan. |
| Commentary 1 | Whether knowingly or unknowingly the repetition | A quotation closes at "the worshipper of Krishna is not." but where it opens is lost (here, or at a later sentence). |
| Commentary 1 | II. The meaning which was given | Numeral of the second opening verse of the Vyakhya; its partner "I." is not in the scan. Moved unchanged to the Vyakhya of name 1. |
| Commentary 2 | the root Vish. to pervade | Probably "Vish, to pervade" or "Vish to pervade". |
| Commentary 3 | "Or because He pleases the gods by himself | This sentence is in quotation marks up to "name of a deity." though it is commentary, not scripture; the marks may be scan errors, but they pair up, so left. |
| Commentary 14 | in the body (Par) | u read as a: "Pur" or "Pūr". |
| Commentary 14 | (par) everything | u read as a: "pur", "pūr" or similar ("before"). |
| Commentary 14 | he pervades (Par) | u read as a: "Pur" or "Pūr". |
| Commentary 14 | the letter 'a' into 'a,' | The two letters are the same in the scan; one had a different vowel or a long mark ("ā", or "u"). |
| Commentary 16 | 16 and 17 are one in Ku. | A note on the numbering, printed beside the heading, not part of the comment; and it is not clear which edition "Ku." is (possibly a misreading). |
| Commentary 17 | from the root as to enjoy | The root (Sanskrit aś) probably had a mark or italics: "as'" or "as, to enjoy". |
| Commentary 23 | Ka means (Brahma) A (Vishnu) | Punctuation unclear: perhaps "Ka means (Brahma), A (Vishnu)". |
| Commentary 30 | Some acharyas make 30 and 31 one name. | Looks like a footnote to 30 or 31, set before the commentary 'Of all beings during Pralaya'; place not certain |
| Commentary 32 | by means of । will | A word may be lost here; likely 'His will' or 'his will' |
| Commentary 47 | It is thus explained even though | Probably 'It is thus explained: even though' |
| Commentary 55 | Old The Rigveda | 'Old' is either the word being glossed with its punctuation lost ('Old:') or a stray repeat of the heading |
| Commentary 66 | (Dya to kill) | The Sanskrit root is garbled; perhaps 'Da' or 'Dyati' |
| Commentary 101 | the boar' (kapi) | Opening quotation mark lost; either "the 'boar'" or "'the boar'" |
| Commentary 101 | (Vrisha)= Indra; Aku sins and Pi-absorb and remove | Garbled split of the name Vrisha-aka-pi; likely 'Aka, sins, and Pi, absorb and remove' |
| Commentary 108 | (measured Sammitah). By every other thing. | '(measured Sammitah)' seems to be a gloss from the heading: 'Unlimited (Asammitah)... By every other thing'; right place not certain |
| Commentary 114 | (Rud to cry') | Opening quotation mark lost or closing one misplaced; likely "('Rud' to cry)" |
| Commentary 116 | Babhruh Earth or Adisesha | A colon or dash seems lost after "Babhruh" ("Babhruh: Earth or Adisesha"). |
| Commentary 121 | 'Vara' excellent | A colon or dash seems lost after 'Vara' (and after 'aroha'). |
| Commentary 126 | "wicked men. Or he who sends to hell | The quotation marks look misplaced: one opens before "wicked men" and closes only after "happiness". Perhaps the book has none, or closes after "wicked men". |
| Commentary 153 | his eyes." Having thus | Quotation marks do not pair: either a mark is lost before "Having thus" or the one after "his eyes." is extra, the passage from the Harivamsa running on to the end. |
| Commentary 184 | Good the followers | A colon or dash seems lost after "Good" ("Good: the followers of the Vedas"). |
| Commentary 187 | Ka Go+Vid. has the following ten meanings | From "Ka." to the end is a note from another commentary, not Shankara. Should it be shown separately? |
| Commentary 187 | He is in 59 the person residing in the eyes | Wording is odd at a page break ("He is in / the person residing in the eyes"); perhaps "He is the person residing in the eyes". |
| Commentary 212 | Ka. He is the support of the Satyaloka. | "Ka." marks a note from another commentary, not Shankara. Should it be shown separately? |
| Commentary 216 | Tanmātrās | The last macron is doubtful: the usual word is Tanmātra, plural Tanmātras. The scan has the same spelling at No. 561. |
| Commentary 238 | (Srit). | Fragment. Perhaps the variant ending "(Srik)" matching "Visvasrik" in the note, with other words lost. |
| Commentary 245 | Nara': the ether | Probably "Nāra" (what comes from Nara), the macron lost; so also in "The categories (Tattvas) are called Nara". |
| Commentary 245 | come out of Nāra (God) | Sense and Manu 1-10 suggest "Nara" without the macron; scan has "Nära". |
| Commentary 273 | S'ipi rays, which he permeates | A mark such as "=" or ":" seems lost after "S'ipi". |
| Commentary 275 | Tejas valour and other qualities. And effulgence (Dyutidharah). | A mark seems lost after "Tejas". |
| Commentary 275 | Effulgence of wisdom | Probably belongs straight after "And effulgence (Dyutidharah)", before the Gita quotation; the scan puts it last. |
| Commentary 293 | An Pranas; La receives | Marks such as "=" or ":" seem lost after "An" and "La". |
| Commentary 313 | lexico-graphers | Probably a line-end hyphen ("lexicographers"), but the scan has the same hyphen in another passage, so it may be the book's form. |
| Commentary 330 | Or the objects desired; | 'Or' may be a misreading of 'Of' ('The granter of boons. Of the objects desired; or he who...'). The scan also has 'Or'. |
| Commentary 332 | (vas or vas to cover) | The same root is printed twice; the scan probably lost a mark that told two forms apart, perhaps 'vas or vās'. |
| Commentary 374 | mooted by his will | 'mooted' does not fit the grammar beside 'agitates'; likely a misread word, perhaps 'entering' or 'rooted'. The scan has 'mooted'. |
| Commentary 387 | In Dhruva and others | Perhaps 'To Dhruva and others'. The scan has 'In'. |
| Commentary 397 | I am the MargasIrsha, the month of months. | A quotation from the Gita with no quotation marks at either end; they may have been lost. |
| Commentary 409 | or He who is saluted | The heading has a second reading that was dropped when the text was cut up: 'Pranavah (or Pranavah-Bending)', probably 'Pranamah'. This sentence explains it. |
| Commentary 418 | (Bh. G., 7-9 & 10-30) says | The sentence has no subject before the reference, and 7-9 is the same number cited at 414; a word may be lost or the number wrong. |
| Commentary 456 | Spending fifteen years | The exile is fourteen years. The words are clear in the scan; may be the book's own. |
| Commentary 479 | 6-6-14 | The quoted words are usually cited as Chandogya 6-1-4; number may be misread. |
| Commentary 501 | Kapi': may mean | Colon may be a misread mark; possibly "'Kapi' may mean". |
| Commentary 529 | Darma Wisdom, etc. | A colon may be lost: 'Dharma: Wisdom, etc.' (compare 'Dharma: knowledge and other qualities' under 289). |
| Commentary 531 | the great Rishi' as | An opening quotation mark is lost: either "'the great Rishi'", "the 'great Rishi'" or "the great 'Rishi'". |
| Commentary 531 | The (Sve. Up., 5-2) says | 'Sruti' seems to be missing after 'The', but the book has a similar 'The (Vishnu Pr., 3-4-5) says' under 550. |
| Commentary 539 | Go speech | A sign or comma between the word and its gloss seems lost; likely "Go: speech" or "Go = speech" |
| Commentary 546 | "He is named 'Gadadhara,' | The whole entry stands in quotation marks but no source is named; a "The ... says" may be lost, or the marks may be stray |
| Commentary 568 | meaning wielding... | The sentence stops at the dots in the scan too; the end is either lost or left out by the translator |
| Commentary 574 | Deva, Vrata, and Saman | Three Samans are named; the first two may be one word, Devavrata. May be as printed |
| Commentary 575 | Lord (Bh. G., 10-22) says | "The" may be lost before "Lord"; the scan also lacks it here and at name 655 |
| Commentary 604 | Sri The Vedas | A sign between the word and its gloss seems lost; likely "Sri: the Vedas" or "Sri = The Vedas" |
| Commentary 648 | "... are in the Earth." | The opening words of the Vishnu Purana quotation are missing in the scan too; probably left out by the translator |
| Commentary 658 | VI' | The root is vī; the capital I may be a misread long i (Vī), as in "jIvas" at 665. Left as VI, only the quotation mark restored. |
| Commentary 715 | (in the lotus) of the heart | The bracket may belong after "heart": "(in the lotus of the heart)". The scan reads as here. |
| Commentary 730 | come out | Only the closing quotation mark is certain; the three dots before it are supplied from the pattern of the other broken-off quotations. |
| Commentary 732 | Seat He is sought | A colon or dash seems lost after "Seat". |
| Commentary 763 | Maha-Up..... 12 | Garbled reference. Probably "Maha. Up., 12", as printed under 836, but the dots may hide a lost number. |
| Commentary 804 | to mean chariot,' Mahagarta'; He | Two opening quotation marks seem lost. Likely: to mean 'chariot,' 'Mahagarta'; He. Could also be: chariot, 'Mahagarta'; He. |
| Commentary 827 | Man. Up., 2-4 | Possibly "Mun. Up." (Mundaka), misread; the passage is from the Mundaka. |
| Commentary 844 | emanated Rigveda | The scan has a space before the last full stop, so the quotation may have ended with dots ("Rigveda . . ."), as under 789. |
| Commentary 889 | then the destroyer of misery'. | A closing quotation mark has no opening one. Likely 'the destroyer of misery' with the opening mark lost, or the mark is a misread footnote numeral. |
| Commentary 906 | he has no desire; hatred, etc. | Likely 'he has no desire, hatred, etc.' with a comma misread as a semicolon. |
| Commentary 912 | (Bh. G., 15-65) | The same verse is cited as 15-15 under name 848, and chapter 15 has only 20 verses. Likely reading 15-15. |
| Commentary 915 | Cruelty it is a mental modification | Likely 'Cruelty: it is a mental modification' with the colon lost, or an extra 'it' in print. |
| Commentary 915 | free from every (kind) of desire | Likely 'every (kind of) desire'; the bracket may be misplaced in the print itself. |
| Commentary 936 | Ka. Chaturasrah (Four-divisioned) | From 'Ka.' to the end is not Shankara. The preface says 'Ka.' marks additions from an anonymous Karika commentary. Decide whether it should stay in the Shankara text. |
| Commentary 936 | a Yandra, square in shape | Likely 'Yantra' (ritual diagram); may be Sastry's own spelling. |
| Commentary 951 | has no other support or the name can be taken | A stop or semicolon seems to be missing after 'support'; likely 'has no other support; or the name can be taken'. |
| Commentary 963 | "The words Tattva | A double quotation mark opens the entry and is never closed. Either it should close after "real Truth." or it is a misread single mark before Tattva and should go (likely, as no source is named). |
| Commentary 967 | the tree of 'Samsara of the worlds | A single quotation mark opens before Samsara and never closes: either 'Samsara' was in quotes or the mark is a speck. |
| Commentary 1000 | (Sarvapraharanayudhomnnamah) | The Sanskrit phrase looks garbled (the doubled n at least); perhaps "Sarvapraharanayudha Om namah" run together. The scan reads the same. |
| Vyakhya 71 | consort of Hari garbha the protector | Punctuation lost; likely 'consort of Hari; garbha, the protector' |
| Vyakhya 84 | vat the possessor | Likely 'vat, the possessor' (the suffix vat in Atmavan); the words themselves seem right |
| Vyakhya 92 | rogue Elephant Vi-a-la. He identifies himself specially (Vi) (La) | Likely a full stop after Elephant and 'Vi-a-la:' starting the next explanation; something may be lost between (Vi) and (La) |
| Vyakhya 108 | Raman's story, 1-20-2 | Rama's story (Ramayana 1-20-2) is meant; likely 'Rama's' or 'Ramayana' |
| Vyakhya 125 | Vishvak on all sides | A colon or dash seems lost after "Vishvak" ("Vishvak: on all sides"). |
| Vyakhya 140 | beautifully limbed' | The opening quotation mark is lost; probably before "four-armed", but it could be before "beautifully". |
| Vyakhya 167 | Ka Madhava; Ma, meditation | "Ka." marks a note from another commentary, not the Vyakhya. The book prints it here; should it be shown separately? |
| Vyakhya 251 | As one; making the devotees, shining | Raw scan has "(250 and 251)" just before "Vya."; probably it read "(250 and 251) As one: making the devotees shining". |
| Vyakhya 303 | (Kath. Up., 2-24) "To him | A word such as "says:" seems missing; the scan lacks it too. |
| Vyakhya 551 | Adhridha | Likely Adridha, the opposite of the heading Dridhah; may be the printed spelling |
| Vyakhya 564 | ad from Vishnu itya to be obtained. i.e., | Splits the name as ad + itya; punctuation lost. Likely "Ad: from Vishnu; itya: to be obtained; i.e., from Vishnu salvation..." |
| Vyakhya 570 | S'astras | S' probably stands for a printed Ś; the same form runs through the scan. Likely Śastras or Sastras |
| Vyakhya 608 | S'ri | S' probably stands for a printed Ś; likely Śri |
| Vyakhya 635 | Ku Pushkara and other places of pilgrimage and Bha: He shines | Likely "Ku: Pushkara and other places of pilgrimage, and Bha: He shines"; the sign after Ku seems lost |
| Vyakhya 652 | Pala protector | A comma or dash may be lost between word and gloss ("Pala, protector"). |
| Vyakhya 671 | He takes good steps | "good" where the name and its meaning have "great"; may be the translator's own word. |
| Vyakhya 727 | sa destroyer, and va indweller | Dashes or commas may be lost between each syllable and its gloss. |
| Vyakhya 728 | Ka brightness | A comma or dash may be lost between word and gloss ("Ka, brightness"). |
| Vyakhya 788 | Adding to the name, the spread of Daityas. | Makes little sense; the scan has the same words, so something may be misread or lost. |
| Vyakhya 821 | Kakutsa | Perhaps "Kakutstha", but this may be the translator's own spelling; the name occurs only here. |
| Vyakhya 890 | Naikada; | Perhaps 'Naikada:' or 'Naikadah:' introducing the variant name (compare 'Adhanurveda:' at 858); the scan has a semicolon. |
| Verse 1 | Yudhishthira said: | Speaker line for verse 2, printed just before it. Left here because the speaker is a heading, not part of either verse; drop it or move it to verse 2 if the page already shows speakers. The same applies to "Bhishma said:" in verse 3 (which introduces verse 4) and to "Of such :" at the end of verse 12. |
| Verse 2 | to go," That is called | Comma then a capital: probably a full stop after "go" or a small "that". |
| Verse 2 | In the world who is declared | Probably a headword and explanation, "In the world: who is declared", though the scan has no colon. |
| Verse 2 | Men children of Manu. Good Svarga (heaven) | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Men: children of Manu. Good: Svarga (heaven)". |
| Verse 3 | Reciting Japa is of threefold | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Reciting: Japa is of threefold". |
| Verse 3 | Samsara: Avidya, freed: from all other effects, also, in order | Punctuation looks disturbed; probably "Samsara: Avidya. Freed: from all other effects also, in order". |
| Verse 3 | Bhishma one who | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Bhishma: one who". |
| Verse 5 | Always at all times. With devotion entirely given up | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Always: at all times. With devotion: entirely given up". |
| Verse 6 | Vishnu all pervading. | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Vishnu: all pervading." |
| Verse 8 | Light bare consciousness | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Light: bare consciousness". (This text is now in verse 9.) |
| Verse 10 | (3 Indian hours) | An Indian hour (24 minutes) gives two to a Muhurta, so the numeral may be misread; the scan also has 3. |
| Verse 10 | one who, repeats the name | Misplaced comma, perhaps "one, who repeats" or no comma; may be as printed. |
| Verse 10 | God of Gods because He stands | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "God of Gods: because He stands". |
| Verse 10 | emanation of You there is nothing | A stop is missing after "You"; probably a semicolon. |
| Verse 10 | appellation of Atman "Thou art, indeed, I. O. Sir! I am indeed, thou." | Punctuation garbled: probably a colon after Atman, and "Thou art, indeed, I, O, Sir! I am, indeed, thou." |
| Verse 10 | the same is here (Tai. Up., 2-8-5): Both He | Two quotations run into one; probably 'the same is here." (Tai. Up., 2-8-5): "Both He'. |
| Verse 10 | the Self all this is Brahman only | A stop is missing after "Self"; probably a semicolon. |
| Verse 10 | (Cheha. Up. (VI-8-7) | One bracket too many; the book writes both "Chcha. Up. (VI-8-7)" and "(Chcha. Up. VI-8-7)". The misread "Cheha" is corrected. |
| Verse 10 | XIII-L | Reference garbled; the verse quoted is Gita 13-2 in most editions (13-1 in some), so probably XIII-1 or XIII-2. |
| Verse 10 | (Chcha. Up., 24-1) | The first number of the reference is missing; probably 7-24-1. |
| Verse 10 | Then the Rishis said thou art inclined to evil | Marks for the speech and for the end of the outer Mahabharata quotation are missing; probably 'said: "Thou art inclined ... authoritative to us."' The nested quotations through "again reach heaven" do not balance. |
| Verse 10 | ends of the earth.) When he says: "three | The Rigveda quotation has no closing mark; probably 'ends of the earth)." "When he says: ', since the explanation that follows also ends with a closing mark. |
| Verse 10 | Bh. G. (10-15) | The same words are cited as 10-25 under verse 8, so probably 10-25. |
| Verse 12 | Of Vishnu of the one Deity | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Of Vishnu: of the one Deity". |
| Verse 13 | tautalogous | Misspelling of "tautologous"; may be the printer's own. |
| Verse 122 | Hereafter because like | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Hereafter: because like". |
| Verse 123 | (by knowing the meanings of the Vedas or by mastering (Vedanta)," | One bracket too many opened; probably "mastering Vedanta)," with a single pair. |
| Verse 123 | without knowing God. Neither by action | Two different sources run together; probably 'knowing God." "Neither by action', but the scan has no marks here. |
| Verse 132 | Faith the theistic idea. | A headword followed directly by its explanation; elsewhere the book has a colon between them, so the scan probably dropped one: "Faith: the theistic idea." |
| Meaning 439 | The great sacrificer | The heading reads so, but the name and the comment mean the sacrifice; possibly 'The great sacrifice'. |
| Meaning 824 | (the tree of saṃsāra) | The scan heading is only "The Asvattha."; the words in brackets are not in the printed heading though the meaning is labelled as Sastry's. |
| Meaning 927 | Vīrahā — who destroys the various evil paths of worldly men | Editorial wording. The heading reads: 'The destroyer (ha) of various (vi) evil paths. (ira) (Viraha).' Sastry's own words would be 'The destroyer (ha) of various (vi) evil paths (ira)'; the commentary then continues 'Of worldly men by conferring on them salvation.' |
