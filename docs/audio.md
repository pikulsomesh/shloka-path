# Chanting clips

There are 8,291 clips of printed lines (664 minutes). They cover the Vishnu Sahasranama and its stotrams, the Lalita Sahasranama and Trishati, the Shiva Sahasranama, the Soundarya Lahari, the whole Bhagavad Gita, the whole Devi Mahatmya, chapter 40 of the Padma Purana's last book, the Venkatesha hymns, the daily prayers, ten lists of names and about 80 other hymns. There are also 138 clips of long single words. The voice is synthetic. **No person has reviewed any of them**, so the app labels them unreviewed.

## Where they are

- The zips in the [`audio-v1` release](https://github.com/pikulsomesh/shloka-path/releases/tag/audio-v1) hold the MP3s, and an `index.json` with every seed and transcript.
- `content/audio/clips.json` and `content/audio/words.json` list the clips with their checksums. `content/audio/release.json` names the zips.
- `clips.json` would be too large for the first visit once whole books are chanted. `tools/clips.ts` makes smaller lists from it when the app is built. Only the list for the texts comes with the app. The lists for the long books, the times of the words and the sizes of the files are fetched when they are needed.
- The clips of a long book are named after the printed number of the verse, such as `devi-mahatmyam-11-9-1`. A verse without a number is named after the one before it (`-10-27-after`), and the closing line of a chapter is `-end`. `BOOKS` in `tools/audio/lines.py` says which books are recorded.
- The publish job unpacks the zips into the site and stops if any checksum differs. **Add the zip to the release before merging a change to `release.json`.**

## Screening

A listening model wrote down each clip, and `tools/audio/screen.py` compared that with the text. A clip passes with at most 6% wrong letters, the right number of syllables and no pause over 0.45 seconds. A line of more than 32 syllables, such as the closing line of a chapter, may hold a breath of up to 0.7 seconds. One that failed was remade up to three times, or once for a single word.

A pass only filters out bad clips. The listening model gets about 4% of letters wrong in its authors' own test, and it can miss a real mistake. It also seems to fail some good clips:

- In sound pictures of two clips where it missed "hā" (`vsn-names-18-1` and `vsn-names-32-2`), the syllable seems to be there.

It often leaves out the word "oṃ". When that is the only problem, `tools/audio/om.py` judges the "oṃ" from the sound: it must fit better than nothing, than a plain "o" and than any other short syllable, and last long enough. It let 188 lines through, many of them chosen from several takes. In `apaduddharaka-rama-1-1` the first recording really had no "oṃ", and was made again.

The voice cut the first word short in "oṃ śāntiḥ śāntiḥ śāntiḥ" (`prayers-6-4`) every time. That clip was made from the text with a fourth "śāntiḥ", which the voice swallowed, so three are heard. **It should be listened to first.**

## Lines that did not pass

The app leaves out these 105 lines until someone listens to them.

| Clip | Printed | Heard |
|---|---|---|
| `apaduddharaka-rama-closing-1-2` | karomi yadyat sakalaṃ parasmai nārāyaṇāyeti samarpayāmi | karomi yadya yat sakalaṃ parasmai nārāyaṇāyeti samarpayāmi |
| `devi-kavacham-24-1` | nāsikāyāṃ sugandhā ca uttaroṣṭhe ca carcikā | nāsikāyāṃ sugandhā cottaroṣṭhe ca carcikā |
| `ganga-stotram-5-1` | patitoddhāriṇi jāhnavi gaṅge khaṇḍitagirivaramaṇḍitabhaṅge | patitoddhāriṇi jāhanavi gaṅge khaṇḍita girivaramaṇḍitabhaṅge |
| `gita-2-3-2` | kṣudraṃ hṛdayadaurbalyaṃ tyaktvottiṣṭha parantapa | kṣudraṃ hṛdaya daurbalyaṃ tyaktvottiṣṭha parara tapa |
| `gita-4-40-1` | ajñaścāśraddadhānaśca saṃśayātmā vinaśyati | agnyaścāśraddadhānaśca saṃśayātmā vinaśyati |
| `gita-6-17-2` | yuktasvapnāvabodhasya yogo bhavati duḥkhahā | yuktasvapnāvabodhasya yogo bhavati duḥkhaḥ |
| `gita-7-3-1` | manuṣyāṇāṃ sahasreṣu kaścidyatati siddhaye | manuṣyāṇāṃ sahasreṣu kaścidya yatatisiddhaye |
| `gita-10-36-2` | jayo’smi vyavasāyo’smi sattvaṃ sattvavatāmaham | jayo sami vyavasāyo smi sattvaṃ sattvavatāmahaṃ |
| `gita-12-8-2` | nivasiṣyasi mayyeva ata ūrdhvaṃ na saṃśayaḥ | nivasiṣyasi mayyevata ūrdhvaṃ na saṃśayaḥ |
| `gita-13-30-2` | yaḥ paśyati tathātmānamakartāraṃ sa paśyati | yaḥ paśyati tathā tamānamakartāraṃ sa paśyati |
| `gita-13-33-2` | sarvatrāvasthito dehe tathātmā nopalipyate | sarvatrāvasthito dehe tathā tamā nopalipyate |
| `gita-14-18-2` | jaghanyaguṇavṛttisthā adho gacchanti tāmasāḥ | jaghanyaguṇavṛtti sathā adho gacchanti tāmasāḥ |
| `gita-18-37-1` | yattadagre viṣamiva pariṇāme’mṛtopamam | yat tadagre viṣamiva pariṇāme mṛtomam |
| `gita-18-38-1` | viṣayendriyasaṃyogādyattadagre’mṛtopamam | viṣayendriyasaṃyogādya tadagre mṛtomaṃ |
| `gopi-gita-1-2` | dayita dṛśyatāṃ dikṣu tāvakāstvayi dhṛtāsavastvāṃ vicinvate | daitadṛśyatāṃ dikṣutāvakāstvayi dhṛtāsavastvāṃ vicinvate |
| `gopi-gita-16-1` | patisutānvayabhrātṛbāndhavānativilaṅghya te’ntyacyutāgatāḥ | patisutāna vaya bhrātṛbāndhavānati vilaṅghyate na tyacyutāgatāḥ |
| `guru-stotram-14-1` | brahmānandaṃ paramasukhadaṃ kevalaṃ jñānamūrtiṃ | brahmandaṃ paramasukhadaṃ kevalaṃ jñānamūrtim |
| `hanuman-108-names-1-3` | oṃ mārutātmajāya namaḥ | mārutātmajāya namaḥ |
| `hanuman-108-names-5-1` | oṃ mahākāyāya namaḥ | mahākāyāya namaḥ |
| `hanuman-108-names-6-6` | oṃ mahābalaparākramāya namaḥ | mahābalaparākramāya namaḥ |
| `hanuman-108-names-12-4` | oṃ mahātejase namaḥ | mahātejase namaḥ |
| `hanuman-108-names-13-6` | oṃ mahārāvaṇamardanāya namaḥ | mahārāvaṇamardanāya namaḥ |
| `karttikeya-stotram-1-1` | yogīśvaro mahāsenaḥ kārtikeyo’gninandanaḥ | yogīśvaro mahāsenaḥ kārtike yoganinandanaḥ |
| `krishna-108-names-18-1` | pārthasārathir avyakto gītāmṛtamahodadhiḥ | pārtha sārathiravyakto gītāmṛtamodadhiḥ |
| `krishna-108-names-21-2` | ity evaṃ kṛṣṇadevasya nāmnām aṣṭottaraṃ śatam | itya evaṃ kṛṣṇadevasya nāmnāāmaṣṭottaraṃ śatam |
| `lakshmi-108-names-8-1` | caturbhujāṃ candrarūpām indirām induśītalām | caturbhujāṃ candrarūpāmindirāminduśītalam |
| `lakshmi-108-names-11-2` | nṛpaveśmagatānandāṃ varalakṣmīṃ vasupradām | nṛpaveśamagatānandāṃ varalakṣmīṃ vasupradām |
| `lalita-trishati-names-32-1` | harṣapradā havirbhoktrī hārdasantamasāpahā | harṣapradā havirbhoktrī hārdasantamasāpaḥ |
| `lsn-names-55-2` | mahābuddhirmahāsiddhirmahāyogeśvareśvarī | mahābuddhirmāsiddhirmāyogeśvareśvarī |
| `lsn-names-79-2` | taruṇī tāpasārādhyā tanumadhyā tamo’pahā | taruṇī tāpasārādhyā tanumadhyā tamopaha |
| `mahalakshmi-ashtakam-6-1` | sthūlasūkṣmamahāraudre mahāśakti mahodare | sthūlasūkṣma mahahāraudre mahāśaktimodare |
| `mahishasura-mardini-11-2` | śritarajanīrajanīrajanīrajanīrajanīkaravaktravṛte | śritarajanīranīra janīra janīra janīkara vaktravṛte |
| `padma-purana-6-40-31-2` | lumpako nāma pāpiṣṭho vastrahīno gatekṣaṇaḥ | lumpako nāma pāpiṣṭho vastrīno gatekṣaṇaḥ |
| `rama-raksha-11-1` | pātālabhūtalavyomacāriṇaśchadmacāriṇaḥ | pātālabhūtalavyomacāriṇchadmacāriṇaḥ |
| `ramashtakam-vyasa-4-1` | sahaprapañcakalpitaṃ hyanāmarūpavāstavam | saḥ prapañcakalpitaṃ hyanāmarūpavāstavam |
| `saraswati-108-names-3-3` | oṃ mahāpātakanāśinyai namaḥ | mahāpātakanāśinyai namaḥ |
| `saraswati-108-names-3-4` | oṃ mahāśrayāyai namaḥ | mahāśrayāyai namaḥ |
| `saraswati-108-names-3-5` | oṃ mālinyai namaḥ | o mālinyai namaḥ |
| `saraswati-108-names-4-3` | oṃ mahotsāhāyai namaḥ | mahotsāhāyai namaḥ |
| `saraswati-108-names-5-1` | oṃ mahāpāśāyai namaḥ | mahāpāśāyai namaḥ |
| `saraswati-108-names-5-2` | oṃ mahākārāyai namaḥ | mahākārāyai namaḥ |
| `saraswati-108-names-5-3` | oṃ mahāṅkuśāyai namaḥ | mahāṅkuśāyai namaḥ |
| `saraswati-108-names-6-5` | oṃ mahāphalāyai namaḥ | mahāphalāyai namaḥ |
| `saraswati-108-names-14-6` | oṃ vārāhyai namaḥ | vārāhyayai namaḥ |
| `saraswati-108-names-18-2` | oṃ mantravidyāyai namaḥ | mantravidyāyai namaḥ |
| `shiva-108-names-3-2` | ugraḥ kapālī kāmārir andhakāsurasūdanaḥ | ugraḥ kapālī kāmārira andhakāsurasūdanaḥ |
| `shiva-108-names-11-2` | śāśvataḥ khaṇḍaparaśur ajaḥ pāśavimocakaḥ | śāśvataḥ khaṇḍapaśuurajaḥ pāśa vimocakaḥ |
| `shiva-aparadha-2-3` | nānārogātiduḥkhādruditaparavaśaḥ śaṅkaraṃ na smarāmi | nānārogātiduḥkhād ruditapavaśaḥ śaṅkaraṃ na smarāmi |
| `shiva-mahimna-11-2` | daśāsyo yadbāhūnabhṛta raṇakaṇḍūparavaśān | daśāsyo yadbāhūna bhṛta raṇakaṇḍūpavaśān |
| `shiva-manasa-puja-4-1` | ātmā tvaṃ girijā matiḥ sahacarāḥ prāṇāḥ śarīraṃ gṛham | ātvvaṃ girijāmatiḥ sahacarāḥ prāṇāḥ śarīraṃ gṛham |
| `shiva-manasa-puja-4-2` | pūjā te viṣayopabhogaracanā nidrā samādhisthitiḥ | pūjā te viṣayobhogaracanā nidrā samādhisthitiḥ |
| `shiva-sahasranama-44-2` | uṣṇīṣī ca suvaktraśca udagro vinatastathā | uṣṇīṣī ca suvaktraścodagro vinatastathā |
| `shiva-sahasranama-52-1` | adharṣaṇo dharṣaṇātmā yajñahā kāmanāśakaḥ | adharṣaṇo dharṣaṇātmā yajñaḥ kāmanāśakaḥ |
| `shiva-sahasranama-70-1` | pakṣī ca pakṣarūpaśca atidīpto viśāṃpatiḥ | pakṣī ca pakṣarūpaścātidīpto viśāṃpatiḥ |
| `shiva-sahasranama-85-1` | kṛṣṇavarṇaḥ suvarṇaśca indriyaṃ sarvadehinām | kṛṣṇavarṇaḥ suvarṇaścendriyaṃ sarvadehinām |
| `shiva-sahasranama-92-2` | amoghārthaḥ prasādaśca abhigamyaḥ sudarśanaḥ | amoghārthaḥ prasādaścābhigamyaḥ sudarśanaḥ |
| `shiva-sahasranama-118-1` | mahāketurmahādhāturnaikasānucaraścalaḥ | mahāketurmādhāturnaikasāānucaraścalaḥ |
| `shiva-sahasranama-119-2` | saṃyogo vardhano vṛddho ativṛddho guṇādhikaḥ | saṃyogo vardhano vṛddhotivṛddho guṇādhikaḥ |
| `shiva-sahasranama-137-1` | karṇikāramahāsragvī nīlamauliḥ pinākadhṛt | karṇikāra mahahāsragvī nīlamauliḥ pinā kadhṛt |
| `shiva-sahasranama-163-2` | stuvantaḥ stūyamānāśca tuṣyanti ca ramanti ca | stuvanttūyamānāśca tuṣyanti ca ramanti ca |
| `soundarya-lahari-13-4` | haṭhāttruṭyatkāñcyo vigalitadukūlā yuvatayaḥ | haṭhātṛṭyat kāñcyo vigalitadukūlāyuvatayaḥ |
| `soundarya-lahari-28-3` | karālaṃ yatkṣvelaṃ kabalitavataḥ kālakalanā | karālaṃ yacchvelaṃ kabalitavataḥ kālakalanā |
| `soundarya-lahari-57-3` | anenāyaṃ dhanyo bhavati na ca te hāniriyatā | anenāyaṃ dhanyo bhavati naca tehāāniryatā |
| `soundarya-lahari-82-1` | karīndrāṇāṃ śuṇḍānkanakakadalīkāṇḍapaṭalīm | karīndrāṇāṃ śuṇḍān kanakadalī kāṇḍapaṭalīṃ |
| `surya-108-names-4-1` | vaidyuto jāṭharaś cāgnir aindhanas tejasāṃ patiḥ | vaidyuto jāṭharaścāgniraaindhanastejasāṃ patiḥ |
| `surya-ashtakam-11-1` | strītailamadhumāṃsāni yastyajettu raverdine | sa trītailamadhumāṃsāni yastyajetturaverdine |
| `vishnu-100-names-2-2` | avyaktaṃ śāśvataṃ viṣṇum anantam ajam avyayam | avyaktaṃ śāśvataṃ viṣṇumanantaṃ majaṃmavyayam |
| `vishnu-100-names-7-2` | vareṇyaṃ varadaṃ viṣṇum ānandaṃ vasudevajam | vareṇyaṃ varadaṃ viṣṇuṃnandaṃ vasudevajaṃ |
| `vsn-names-18-1` | vedyo vaidyaḥ sadāyogī vīrahā mādhavo madhuḥ | vedyo vaidyaḥ sadā yogī vīraḥ mādhavo madhuḥ |
| `vsn-names-19-1` | mahābuddhirmahāvīryo mahāśaktirmahādyutiḥ | mahābuddhirmāvīryo mahāśaktirmādyutiḥ |
| `vsn-names-42-2` | pararddhiḥ paramaspaṣṭastuṣṭaḥ puṣṭaḥ śubhekṣaṇaḥ | parddhiḥ paramaspaṣṭastuṣṭaḥ puṣṭaḥ śubhekṣaṇaḥ |
| `vsn-names-61-1` | sudhanvā khaṇḍaparaśurdāruṇo draviṇapradaḥ | sudhanvā khaṇḍapaśurdāruṇo draviṇapradaḥ |
| `vsn-names-72-2` | mahākraturmahāyajvā mahāyajño mahāhaviḥ | mahākraturmāyajvā mahāyajño mahāhaviḥ |
| `vsn-closing-11-3` | karomi yadyat sakalaṃ parasmai | karomi yadya yat sakalaṃ parasmai |
| `devi-mahatmyam-1-5-1` | tasya tairabhavad yuddhamatiprabaladaṇḍinaḥ | tasya tairabhavadya yuddhamatiprabaladaṇḍinaḥ |
| `devi-mahatmyam-1-20-1` | so’haṃ na vedmi putrāṇāṃ kuśalākuśalātmikām | so haṃnna vedmi putrāṇāṃ kuśākuśalātmikam |
| `devi-mahatmyam-1-35-1` | divāndhāḥ prāṇinaḥ kecid rātrāvandhāstathāpare | divāndhāḥ prāṇinaḥ kecid rātrā vandhāstathāāpe |
| `devi-mahatmyam-1-59-2` | kālarātrirmahārātrirmoharātriśca dāruṇā | kālarātrirmārātrirmoharātriśca dāruṇā |
| `devi-mahatmyam-1-60-2` | lajjā puṣṭistathā tuṣṭistvaṃ śāntiḥ kṣāntireva ca | lajjāpuṣṭistathā tuṣṭistvaṃ śāntihi kṣāntireva ca |
| `devi-mahatmyam-1-72-1` | samutthāya tatastābhyāṃ yuyudhe bhagavān hariḥ | samutthāya tatastābhyāṃ yudhe bhagavān hariḥ |
| `devi-mahatmyam-2-5-1` | sūryendrāgnyanilendūnāṃ yamasya varuṇasya ca | sūryendrājñanilendūnāṃ yamasya varuṇasya ca |
| `devi-mahatmyam-2-10-2` | nirgataṃ sumahattejastaccaikyaṃ samagacchata | nirgataṃ sumat tejastaccaikyaṃ samagacchata |
| `devi-mahatmyam-2-45-2` | yuyudhe saṃyuge tatra tāvadbhiḥ parivāritaḥ | yudhe saṃyuge tatra tāvadbhiḥ parivāritaḥ |
| `devi-mahatmyam-2-54-1` | yuyudhuste paraśubhirbhindipālāsipaṭṭiśaiḥ | yudhuste paraśubhirbhindipālāsapaṭṭiśaiḥ |
| `devi-mahatmyam-2-61-1` | keṣāñcidbāhavaśchinnāśchinnagrīvāstathāpare | keṣāñcidbāhavaśchinnāśchinnagrīvāstathāāpe |
| `devi-mahatmyam-2-64-2` | kabandhāśchinnaśirasaḥ khaḍgaśaktyṛṣṭipāṇayaḥ | kabandhāchinnaśirasaḥ khaḍgaśa tṛṣṭipāṇayaḥ |
| `devi-mahatmyam-3-3-1` | tasya cchittvā tato devī līlayaiva śarotkarān | tasya cachittvā tato devī līlayaiva śarotkarān |
| `devi-mahatmyam-3-20-2` | asinaivāsilomānamacchidat sā raṇotsave | asi naivāsi lo mamacchidatsāraṇotsave |
| `devi-mahatmyam-4-25-2` | bhrāmaṇenātmaśūlasya uttarasyāṃ tatheśvari | bhrāhmaṇenātmaśūlasya uttaraḥsyāntatheśvarī |
| `devi-mahatmyam-4-35-1` | iti prasāditā devairjagato’rthe tathā’tmanaḥ | iti prasāditā devairjagato rthe tathā tamanaḥ |
| `devi-mahatmyam-5-66-2` | sā tvamasmānupāgaccha yato ratnabhujo vayam | sā tvamasmupāgaccha yato ratnabhujo vayam |
| `devi-mahatmyam-5-69-2` | durgā bhagavatī bhadrā yayedaṃ dhāryate jagat | durgā bhagavatī bhadrāya eedaṃ dhāryate jagat |
| `devi-mahatmyam-6-4-1` | tatparitrāṇadaḥ kaścidyadi vottiṣṭhate’paraḥ | tatparitrāṇadaḥ kaścidya yadivottiṣṭhate paraḥ |
| `devi-mahatmyam-7-5-1` | bhrukuṭīkuṭilāttasyā lalāṭaphalakād drutam | bhṛkuṭīkuṭilāt tasyālalāṭaphalakādrutam |
| `devi-mahatmyam-8-20-1` | vajrahastā tathaivaindrī gajarājopari sthitā | vajrahastā tathaivaindrīgajarājopari sathitā |
| `devi-mahatmyam-8-34-2` | peturvidāritāḥ pṛthvyāṃ rudhiraughapravarṣiṇaḥ | peturvidāritāḥ pṛthivyāṃ rudhiraughapravarṣiṇaḥ |
| `devi-mahatmyam-9-14-1` | tataḥ paraśuhastaṃ tamāyāntaṃ daityapuṅgavam | tataḥ paraśuhastaṃ tamāyāṃāntaṃ daityapuṅgavam |
| `devi-mahatmyam-10-1-2` | hanyamānaṃ balaṃ caiva śumbhaḥ kruddho’bravīdvacaḥ | hanyamānaṃ balaṃ caiva śumbhaḥ kruddho bravīdva vacaḥ |
| `devi-mahatmyam-11-5-1` | vidyāḥ samastāstava devi bhedāḥ striyaḥ samastāḥ sakalā jagatsu | vidyāḥ samastāstava deevabhedā sa triyaḥ samastāḥ sakalā jagatsu |
| `devi-mahatmyam-11-12-2` | kauśāmbhaḥkṣarike devi nārāyaṇi namo’stu te | kauśāmbhahakṣarike davi nārāyaṇi namotu te |
| `devi-mahatmyam-11-15-1` | śaṅkhacakragadāśārṅgagṛhītaparamāyudhe | śaṅkhacakragadā śā rṅgagṛhītapamāyudhe |
| `devi-mahatmyam-11-38-1` | vaivasvate’ntare prāpte aṣṭāviṃśatime yuge | vaiva svate nantare prāpte aṣṭāviṃśatime yuge |
| `devi-mahatmyam-12-8-2` | sadā na tadvimokṣyāmi sāṃnidhyaṃ tatra me sthitam | sadā na tadva vimokṣyāmi sānnidhyaṃ tatra me sthitam |
| `devi-mahatmyam-12-9-1` | balipradāne pūjāyāmagnikārye mahotsave | balipradāne pūjāyāmagnikārārye mahotsave |
| `devi-mahatmyam-13-1-2` | evamprabhāvā sā devī yayedaṃ dhāryate jagat | evaṃ prabhāvāsā devī ya eedaṃ dhāryate jagat |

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
4. Run `python tools/audio/om.py --index index.json --assets assets`. The assets folder must hold the older clips too, because it learns from them.
5. Run `python tools/audio/lines.py manifest --index index.json --assets assets --zip clips-2.zip`, with the next free number. The new zip holds only the clips that are new or were made again.
6. Add the new zip to the release, then merge the changed files in `content/audio`.
