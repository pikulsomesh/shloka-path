# Chanting clips

There are 3,126 clips of printed lines (242 minutes). They cover the Vishnu Sahasranama and its stotrams, the Lalita Sahasranama and Trishati, the Shiva Sahasranama, the Soundarya Lahari, chapters 12 and 15 of the Bhagavad Gita, chapter 40 of the Padma Purana's last book, the Venkatesha hymns, the daily prayers and many short hymns. There are also 138 clips of long single words. The voice is synthetic. **No person has reviewed any of them**, so the app labels them unreviewed.

## Where they are

- The zips in the [`audio-v1` release](https://github.com/pikulsomesh/shloka-path/releases/tag/audio-v1) hold the MP3s, and an `index.json` with every seed and transcript.
- `content/audio/clips.json` and `content/audio/words.json` list the clips with their checksums. `content/audio/release.json` names the zips.
- `clips.json` would be too large for the first visit once whole books are chanted. `tools/clips.ts` makes smaller lists from it when the app is built. Only the list for the texts comes with the app. The lists for the long books, the times of the words and the sizes of the files are fetched when they are needed.
- The clips of a long book are named after the printed number of the verse, such as `devi-mahatmyam-11-9-1`. A verse without a number is named after the one before it (`-10-27-after`), and the closing line of a chapter is `-end`. `BOOKS` in `tools/audio/lines.py` says which books are recorded.
- The publish job unpacks the zips into the site and stops if any checksum differs. **Add the zip to the release before merging a change to `release.json`.**

## Screening

A listening model wrote down each clip, and `tools/audio/screen.py` compared that with the text. A clip passes with at most 6% wrong letters, the right number of syllables and no pause over 0.45 seconds. One that failed was remade up to three times, or once for a single word.

A pass only filters out bad clips. The listening model gets about 4% of letters wrong in its authors' own test, and it can miss a real mistake. It also seems to fail some good clips:

- In sound pictures of two clips where it missed "hā" (`vsn-names-18-1` and `vsn-names-32-2`), the syllable seems to be there.
- In a refrain where it missed "oṃ" (`vsn-vanamali-names-refrain-1`), the "oṃ" seems to be there.
- In `apaduddharaka-rama-1-1`, the "oṃ" does seem to be missing.

## Lines that did not pass

The app leaves out these 73 lines until someone listens to them.

| Clip | Printed | Heard |
|---|---|---|
| `apaduddharaka-rama-1-1` | oṃ āpadāmapahartāraṃ dātāraṃ sarvasaṃpadām | āpadāmapahartāraṃ dātāraṃ sarvasampadām |
| `apaduddharaka-rama-closing-1-2` | karomi yadyat sakalaṃ parasmai nārāyaṇāyeti samarpayāmi | karomi yadya yat sakalaṃ parasmai nārāyaṇāyeti samarpayāmi |
| `dvadasanama-panjara-8-refrain-1` | oṃ nama iti | o nama iti |
| `vsn-dialogue-1-1` | śrutvā dharmānaśeṣeṇa pāvanāni ca sarvaśaḥ | śrutvā dharmaśeṣeṇa pāvanāni ca sarvaśaḥ |
| `vsn-dhyana-1-4` | ānandī naḥ punīyādarinalinagadāśaṅkhapāṇirmukundaḥ | ānandīnaḥ punīyā darilinagadāśaṅkhapāṇirmukundaḥ |
| `vsn-names-18-1` | vedyo vaidyaḥ sadāyogī vīrahā mādhavo madhuḥ | vedyo vaidyaḥ sadā yogī vīraḥ mādhavo madhuḥ |
| `vsn-names-19-1` | mahābuddhirmahāvīryo mahāśaktirmahādyutiḥ | mahābuddhirmāvīryo mahāśaktirmādyutiḥ |
| `vsn-names-30-2` | ṛddhaḥ spaṣṭākṣaro mantraścandrāṃśurbhāskaradyutiḥ | raṛddhaḥ spaṣṭākṣaro mantraścandrāṃśurbhāskaradyutiḥ |
| `vsn-names-32-2` | kāmahā kāmakṛtkāntaḥ kāmaḥ kāmapradaḥ prabhuḥ | kāmaḥ kāmakṛtkāntaḥ kāmaḥ kāmapradaḥ prabhuḥ |
| `vsn-names-42-2` | pararddhiḥ paramaspaṣṭastuṣṭaḥ puṣṭaḥ śubhekṣaṇaḥ | parddhiḥ paramaspaṣṭastuṣṭaḥ puṣṭaḥ śubhekṣaṇaḥ |
| `vsn-names-46-1` | vistāraḥ sthāvarasthāṇuḥ pramāṇaṃ bījamavyayam | vistāraḥ sthāvara sathāṇuḥ pramāṇaṃ bījamavyayam |
| `vsn-names-61-1` | sudhanvā khaṇḍaparaśurdāruṇo draviṇapradaḥ | sudhanvā khaṇḍapaśurdāruṇo draviṇapradaḥ |
| `vsn-names-72-2` | mahākraturmahāyajvā mahāyajño mahāhaviḥ | mahākraturmāyajvā mahāyajño mahāhaviḥ |
| `vsn-names-79-2` | vīrahā viṣamaḥ śūnyo ghṛtāśīracalaścalaḥ | vīraḥ viṣamaḥ śūnyo ghṛtā śīracalaścalaḥ |
| `vsn-names-90-1` | aṇurbṛhatkṛśaḥ sthūlo guṇabhṛnnirguṇo mahān | aṇurbṛhatkṛśaḥ sathūlo guṇabhṛnnirguṇo mahān |
| `vsn-vanamali-names-refrain-1` | śrīsarvapraharaṇāyudha oṃ nama iti | śrīsarvapraharaṇāyudha nama iti |
| `vsn-vanamali-1-refrain-1` | śrīvāsudevo’bhirakṣatu oṃ nama iti | śrīvāsudevobhirakṣatu vonama iti |
| `vsn-phalashruti-22-refrain-1` | na te yānti parābhavam oṃ nama iti | na te yānti parābhavam nama iti |
| `vsn-closing-2-refrain-1` | stuta eva na saṃśaya oṃ nama iti | stuta eva na saṃśaya nama iti |
| `vsn-closing-3-refrain-1` | śrīvāsudeva namo’stu ta oṃ nama iti | śrīvāsudeva namotu tavo nama iti |
| `vsn-closing-5-refrain-1` | śrīrāmanāma varānana oṃ nama iti | śrīrāmanāmavarāna navo nnama iti |
| `vsn-closing-6-refrain-1` | sahasrakoṭīyugadhāriṇa oṃ nama iti | sahasrakoṭīyugadhāriṇa nama iti |
| `vsn-closing-11-3` | karomi yadyat sakalaṃ parasmai | karomi yadya yat sakalaṃ parasmai |
| `gita-12-8-2` | nivasiṣyasi mayyeva ata ūrdhvaṃ na saṃśayaḥ | nivasiṣyasi mayyevata ūrdhvaṃ na saṃśayaḥ |
| `lsn-names-33-2` | brahmopendramahendrādidevasaṃstutavaibhavā | brahmopendramahendrādidevasaṃstutavaibha |
| `lsn-names-55-2` | mahābuddhirmahāsiddhirmahāyogeśvareśvarī | mahābuddhirmāsiddhirmāyogeśvareśvarī |
| `lsn-names-79-2` | taruṇī tāpasārādhyā tanumadhyā tamo’pahā | taruṇī tāpasārādhyā tanumadhyā tamopaha |
| `lsn-names-132-2` | bṛhatī brāhmaṇī brāhmī brahmānandā balipriyā | bṛhatī brāhmaṇī brāhmī brahmandā balipriyā |
| `lsn-closing-5-2` | japennityaṃ prayatnena lalitopāstitatparaḥ | japennityaṃ prayatnena lalitopāsti tat pararaḥ |
| `lsn-closing-68-1` | kalau pāpaikabahule dharmānuṣṭhānavarjite | kalaupāpaikabahule dharmuṣṭhānavarjite |
| `lsn-closing-84-1` | tasmai kupyanti yoginyaḥ so’narthaḥ sumahānsmṛtaḥ | tasmai kupyanti yoginyaḥ so narthaḥ sumān smṛtaḥ |
| `lsn-closing-85-1` | svatantreṇa mayā noktaṃ tavāpi kalaśībhava | svatantreṇa mayā noktaṃ tava pi kalaśībha |
| `prayers-6-1` | oṃ saha nāvavatu saha nau bhunaktu | sahanāvavatu sahanau bhunaktu |
| `prayers-6-4` | oṃ śāntiḥ śāntiḥ śāntiḥ | o śiḥ śāntiḥ śāntiḥ |
| `venkatesha-prapatti-1-2` | tadvakṣaḥsthalanityavāsarasikāṃ tatkṣāntisaṃvardhinīm | tadvakṣa sathalanityavā sarasikān tatkṣāntisaṃvardhinīm |
| `venkatesha-prapatti-3-1` | ānūpurārpitasujātasugandhipuṣpasaurabhyasaurabhakarau samasanniveśau | ānūpa purārpita sujātasugandhipuṣpa saurabhya saurabhakarau samasanniveśau |
| `achyutashtakam-7-1` | vidyududdyotavatprasphuradvāsasaṃ prāvṛḍambhodavatprollasadvigraham | vidyududyotavat prasphuradsasaṃ prāvṛḍaṃ bhodhavat prollasad vigraham |
| `padma-purana-6-40-2-1` | kathayiṣyāmi rājendra bhavataḥ snehabandhanāt | kathayiṣyāmi rājendrabhataḥ snehabandhanāt |
| `padma-purana-6-40-31-2` | lumpako nāma pāpiṣṭho vastrahīno gatekṣaṇaḥ | lumpako nāma pāpiṣṭho vastrīno gatekṣaṇaḥ |
| `guru-stotram-14-1` | brahmānandaṃ paramasukhadaṃ kevalaṃ jñānamūrtiṃ | brahmandaṃ paramasukhadaṃ kevalaṃ jñānamūrtim |
| `hanuman-twelve-names-2-2` | lakṣmaṇaprāṇadātā ca daśagrīvasya darpahā | lakṣmaṇaprāṇadātā ca daśagrīvasya darpaḥ |
| `karttikeya-stotram-1-1` | yogīśvaro mahāsenaḥ kārtikeyo’gninandanaḥ | yogīśvaro mahāsenaḥ kārtike yoganinandanaḥ |
| `lalita-trishati-names-32-1` | harṣapradā havirbhoktrī hārdasantamasāpahā | harṣapradā havirbhoktrī hārdasantamasāpaḥ |
| `lalita-trishati-closing-48-1` | yadyatsādhyatamaṃ kāryaṃ tattadarthamidaṃ japet | yadya yat sādhyatamaṃ kāryaṃ tat tadarthamidaṃ japet |
| `lalita-trishati-closing-56-1` | yo brūyāttriśatīṃ nāmnāṃ tasyānartho mahānbhavet | yo brūyā triśatīnnāmna tasyānartho mahān bhavet |
| `shiva-sahasranama-30-2` | aṣṭottarasahasraṃ tu nāmnāṃ śarvasya me śṛṇu | aṣṭottarasahasraṃ tu nāmnāṃ śasya me śṛṇu |
| `shiva-sahasranama-44-2` | uṣṇīṣī ca suvaktraśca udagro vinatastathā | uṣṇīṣī ca suvaktraścodagro vinatastathā |
| `shiva-sahasranama-48-2` | siṃhaśārdūlarūpaśca ārdracarmāmbarāvṛtaḥ | siṃhaśārdolarūpaścārdracarmāṃbarāvṛtaḥ |
| `shiva-sahasranama-52-1` | adharṣaṇo dharṣaṇātmā yajñahā kāmanāśakaḥ | adharṣaṇo dharṣaṇātmā yajñaḥ kāmanāśakaḥ |
| `shiva-sahasranama-70-1` | pakṣī ca pakṣarūpaśca atidīpto viśāṃpatiḥ | pakṣī ca pakṣarūpaścātidīpto viśāṃpatiḥ |
| `shiva-sahasranama-82-2` | agnijvālo mahājvālo atidhūmro huto haviḥ | agnijvālo mahājvālotidhūmro huto haviḥ |
| `shiva-sahasranama-85-1` | kṛṣṇavarṇaḥ suvarṇaśca indriyaṃ sarvadehinām | kṛṣṇavarṇaḥ suvarṇaścendriyaṃ sarvadehinām |
| `shiva-sahasranama-87-1` | mahānāso mahākamburmahāgrīvaḥ śmaśānabhāk | mahānāso mahākamburmāgrīvaśmaśānabhāk |
| `shiva-sahasranama-90-1` | snehano’snehanaścaiva ajitaśca mahāmuniḥ | snehano snehanaścaivajitaśca mahāmuniḥ |
| `shiva-sahasranama-92-2` | amoghārthaḥ prasādaśca abhigamyaḥ sudarśanaḥ | amoghārthaḥ prasādaścābhigamyaḥ sudarśanaḥ |
| `shiva-sahasranama-93-2` | nābhirnandikaro bhāvaḥ puṣkarasthapatiḥ sthiraḥ | nābhirnandikaro bhāvaḥ puṣkara sathapatiḥ sthiraḥ |
| `shiva-sahasranama-118-1` | mahāketurmahādhāturnaikasānucaraścalaḥ | mahāketurmādhāturnaikasāānucaraścalaḥ |
| `shiva-sahasranama-119-2` | saṃyogo vardhano vṛddho ativṛddho guṇādhikaḥ | saṃyogo vardhano vṛddhotivṛddho guṇādhikaḥ |
| `shiva-sahasranama-136-1` | ūrdhvagātmā paśupatirvātaraṃhā manojavaḥ | ūrdhvagātmā paśupatirvātarmā manojavaḥ |
| `shiva-sahasranama-137-1` | karṇikāramahāsragvī nīlamauliḥ pinākadhṛt | karṇikāra mahahāsragvī nīlamauliḥ pinā kadhṛt |
| `shiva-sahasranama-154-3` | stotavyamarcyaṃ vandyaṃ ca kaḥ stoṣyati jagatpatim | stotavyamarcyaṃ vandyaṃ ca ktoṣyati jagatpatiṃ |
| `shiva-sahasranama-163-2` | stuvantaḥ stūyamānāśca tuṣyanti ca ramanti ca | stuvanttūyamānāśca tuṣyanti ca ramanti ca |
| `shiva-tandava-7-1` | karālabhālapaṭṭikādhagaddhagaddhagajjvaladdhanañjayāhutīkṛtapracaṇḍapañcasāyake | karāla bālapaṭṭikā dhagad dhagad dhagajajvalad dhanañjayā hutīkṛtapracaṇḍa pañcasāyake |
| `soundarya-lahari-12-3` | yadālokautsukyādamaralalanā yānti manasā | yadā lokautsukyādamaralanā yānti manasā |
| `soundarya-lahari-13-4` | haṭhāttruṭyatkāñcyo vigalitadukūlā yuvatayaḥ | haṭhātṛṭyat kāñcyo vigalitadukūlāyuvatayaḥ |
| `soundarya-lahari-28-3` | karālaṃ yatkṣvelaṃ kabalitavataḥ kālakalanā | karālaṃ yacchvelaṃ kabalitavataḥ kālakalanā |
| `soundarya-lahari-31-2` | sthitastattatsiddhiprasavaparatantraiḥ paśupatiḥ | sthitastat tat siddhi prasavapatantraiḥ paśupatiḥ |
| `soundarya-lahari-52-4` | tavākarṇākṛṣṭasmaraśaravilāsaṃ kalayataḥ | tavākarṇākṛṣṭa samaraśaravilāsaṃ kalayataḥ |
| `soundarya-lahari-57-3` | anenāyaṃ dhanyo bhavati na ca te hāniriyatā | anenāyaṃ dhanyo bhavati naca tehāāniryatā |
| `soundarya-lahari-60-2` | pibantyāḥ śarvāṇi śravaṇaculukābhyāmaviralam | pibantyāḥ śāṇi śravaṇaculukābhyāmaviralam |
| `soundarya-lahari-82-1` | karīndrāṇāṃ śuṇḍānkanakakadalīkāṇḍapaṭalīm | karīndrāṇāṃ śuṇḍān kanakadalī kāṇḍapaṭalīṃ |
| `soundarya-lahari-91-3` | atasteṣāṃ śikṣāṃ subhagamaṇimañjīraraṇitacchalādācakṣāṇaṃ caraṇakamalaṃ cārucarite | atasteṣāṃ śikṣāṃ subhagamaṇimañjīraṇitacchalādācakṣāṇaṃ caraṇakamalaṃ cārucarite |
| `surya-ashtakam-11-1` | strītailamadhumāṃsāni yastyajettu raverdine | sa trītailamadhumāṃsāni yastyajetturaverdine |

These 6 single words are left out too.

| Clip | Printed | Heard |
|---|---|---|
| `word-vsn-names-24-1-1` | agraṇīrgrāmaṇīḥ | agraṇirgrāmaṇīḥ |
| `word-vsn-names-62-2-1` | saṃnyāsakṛcchamaḥ | sannyāsakṛcchamaḥ |
| `word-vsn-names-68-1-1` | arciṣmānarcitaḥ | arciṣmarcitaḥ |
| `word-vsn-names-69-1-1` | kālaneminihā | kālane miniha |
| `word-vsn-names-72-2-1` | mahākraturmahāyajvā | mahākraturmāyajvā |
| `word-vsn-names-105-1-1` | yajñabhṛdyajñakṛdyajñī | yajñabhṛdyajñakṛdyagni |

## Texts with tones

The suktams and other Vedic texts are not recorded. In a test on 22 December 2026 with three lines of the Purusha Suktam, the tone marks changed the words in two of them: *sahasraśīrṣā* was heard as *sauhasrau śīrṣā*. Without the marks the words were right, but the tones would be missing.

## Making more

Needed when a text is added or a printed line changes.

1. Open [the notebook in Google Colab](https://colab.research.google.com/github/pikulsomesh/shloka-path/blob/main/tools/audio/colab.ipynb) and follow its three steps. It makes only what is missing. `tools/audio/mac.sh` does the same on a Mac with Apple silicon, but has never been run on one.
2. Unpack the zips into a folder named `clips`. Get `index.json` from the newest zip in the release and put it beside `clips`.
3. Run `python tools/audio/lines.py merge --index index.json --clips clips --assets assets`.
4. Run `python tools/audio/lines.py manifest --index index.json --assets assets --zip clips-2.zip`, with the next free number. The new zip holds only the clips that are new or were made again.
5. Add the new zip to the release, then merge the changed files in `content/audio`.
