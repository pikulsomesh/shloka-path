# Chanting clips

There are 5,555 clips of printed lines (456 minutes). They cover the Vishnu Sahasranama and its stotrams, the Lalita Sahasranama and Trishati, the Shiva Sahasranama, the Soundarya Lahari, chapters 12 and 15 of the Bhagavad Gita, chapter 40 of the Padma Purana's last book, the Venkatesha hymns, the daily prayers, eight lists of names and about 80 other hymns. There are also 138 clips of long single words. The voice is synthetic. **No person has reviewed any of them**, so the app labels them unreviewed.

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

The app leaves out these 127 lines until someone listens to them.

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
| `daridrya-dahana-1-1` | viśveśvarāya narakārṇavatāraṇāya | viśveśvarāya narakārāṇavatāraṇāya |
| `daridrya-dahana-7-2` | nāgapriyāya narakārṇavatāraṇāya | nāgapriyāya narakārārṇavatāraṇāya |
| `devi-kavacham-24-1` | nāsikāyāṃ sugandhā ca uttaroṣṭhe ca carcikā | nāsikāyāṃ sugandhā cottaroṣṭhe ca carcikā |
| `gajendra-moksha-4-2` | aviddhadṛksākṣyubhayaṃ tadīkṣate sa ātmamūlo’vatu māṃ parātparaḥ | aviddhadṛk sākṣyubhayanta dīkṣate sa ātmamūlo vatu māṃ parāt pararaḥ |
| `gajendra-moksha-21-1` | tamakṣaraṃ brahma paraṃ pareśamavyaktamādhyātmikayogagamyam | tamakṣaraṃ brahma pararaṃ pareśamavyaktamādhyātmikayogagamyam |
| `ganesha-108-names-2-2` | sarvasiddhipradaḥ śarvatanayaḥ śarvarīpriyaḥ | sarvasiddhipradaḥ śatanayaḥ śarvarīpriyaḥ |
| `ganesha-108-names-5-2` | kālo grahapatiḥ kāmī somasūryāgnilocanaḥ | kālo grahapatiḥ kāmī somasūryā ganilocanaḥ |
| `ganesha-bhujangam-9-1` | imaṃ sustavaṃ prātarutthāya bhaktyā paṭhedyastu martyo labhetsarvakāmān | imaṃ sustavaṃ prātarutthāya bhaktyā paṭheda yastu martyo labhet sarvakāmān |
| `ganga-stotram-5-1` | patitoddhāriṇi jāhnavi gaṅge khaṇḍitagirivaramaṇḍitabhaṅge | patitoddhāriṇi jāhanavi gaṅge khaṇḍita girivaramaṇḍitabhaṅge |
| `ganga-stotram-7-2` | narakanivāriṇi jāhnavi gaṅge kaluṣavināśini mahimottuṅge | narakanivāriṇi jāhanavigaṅge kaluṣavināśini mahimottuṅge |
| `gopi-gita-1-2` | dayita dṛśyatāṃ dikṣu tāvakāstvayi dhṛtāsavastvāṃ vicinvate | daitadṛśyatāṃ dikṣutāvakāstvayi dhṛtāsavastvāṃ vicinvate |
| `gopi-gita-10-2` | rahasi saṃvido yā hṛdispṛśaḥ kuhaka no manaḥ kṣobhayanti hi | rahasi saṃvido yā hṛdi sapṛśaḥ kuha ka no manaḥ kṣobhayanti hi |
| `gopi-gita-16-1` | patisutānvayabhrātṛbāndhavānativilaṅghya te’ntyacyutāgatāḥ | patisutāna vaya bhrātṛbāndhavānati vilaṅghyate na tyacyutāgatāḥ |
| `govindashtakam-9-2` | govindāṅghrisarojadhyānasudhājaladhautasamastāgho govindaṃ paramānandāmṛtamantaḥsthaṃ sa samabhyeti | govindāṅghrisarojadhyānasudhā jaladhautasamastāgho govindaṃ paramānandāmṛtamantasthaṃsa samabhyeti |
| `krishna-108-names-18-1` | pārthasārathir avyakto gītāmṛtamahodadhiḥ | pārtha sārathiravyakto gītāmṛtamodadhiḥ |
| `krishna-108-names-21-2` | ity evaṃ kṛṣṇadevasya nāmnām aṣṭottaraṃ śatam | itya evaṃ kṛṣṇadevasya nāmnāāmaṣṭottaraṃ śatam |
| `lakshmi-108-names-4-1` | anugrahapradāṃ buddhim anaghāṃ harivallabhām | anugrahapradāṃ buddhima anaghāṃ harivallabham |
| `lakshmi-108-names-8-1` | caturbhujāṃ candrarūpām indirām induśītalām | caturbhujāṃ candrarūpāmindirāminduśītalam |
| `lakshmi-108-names-11-2` | nṛpaveśmagatānandāṃ varalakṣmīṃ vasupradām | nṛpaveśamagatānandāṃ varalakṣmīṃ vasupradām |
| `lakshmi-nrisimha-karavalambam-8-1` | saṃsāravṛkṣamaghabījamanantakarmaśākhāyutaṃ karaṇapatramanaṅgapuṣpam | saṃsāravṛkṣamaghabījamanantakarma śākhāyutaṃ karṇapatramanaṅgapuṣpaṃ |
| `lakshmi-nrisimha-pancharatnam-2-1` | śuktau rajatapratibhā jātā kaṭakādyarthasamarthā cedduḥkhamayī te saṃsṛtireṣā nirvṛtidāne nipuṇā syāt | śuktau rajatapratibhā jātā kaṭakādyarthasamarthā ced duḥkhamayīte saṃsṛtireṣā nirvṛtidāne nipuṇā syāt |
| `mahalakshmi-ashtakam-6-1` | sthūlasūkṣmamahāraudre mahāśakti mahodare | sthūlasūkṣma mahahāraudre mahāśaktimodare |
| `mahishasura-mardini-11-2` | śritarajanīrajanīrajanīrajanīrajanīkaravaktravṛte | śritarajanīranīra janīra janīra janīkara vaktravṛte |
| `mahishasura-mardini-20-1` | tava vimalendukulaṃ vadanendumalaṃ kalayannanukūlayate | tava vimalendukulaṃ vadanendumalaṃ kalayannanukūlayate |
| `narayana-kavacham-6-2` | oṃ namo nārāyaṇāyeti viparyayamathāpi vā | namo nārāyaṇāyeti viparyayamatha pi vā |
| `narayana-kavacham-8-2` | ṣakāraṃ tu bhruvormadhye ṇakāraṃ śikhayā nyaset | ṣakāraṃ tu bhruvormadhya eṇakāraṃ śikhayāānyaset |
| `narayana-kavacham-10-2` | oṃ viṣṇave nama iti | viṣṇave nama iti |
| `narayana-kavacham-12-1` | oṃ harirvidadhyānmama sarvarakṣāṃ nyastāṅghripadmaḥ patagendrapṛṣṭhe | harirvidadhyānmama sarvarakṣānyastāṅghripadmaḥ patagendrapṛṣṭhe |
| `narayana-kavacham-15-1` | rakṣatvasau mādhvani yajñakalpaḥ svadaṃṣṭrayonnītadharo varāhaḥ | rakṣatvasaumādhvaniyajñakalpaḥ svadaṃṣṭrayo naneītadharo varāhaḥ |
| `narayana-stotram-5-1` | muralīgānavinoda vedastutabhūpāda | muralī gānavinodavedtuta bhūpāda |
| `rama-108-names-17-2` | paraṃ jyotiḥ paraṃ dhāma parākāśaḥ parātparaḥ | paraṃ jyotiḥ paraṃ dhāma parākāśaḥ parāt pararaḥ |
| `rama-raksha-11-1` | pātālabhūtalavyomacāriṇaśchadmacāriṇaḥ | pātālabhūtalavyomacāriṇchadmacāriṇaḥ |
| `ramashtakam-vyasa-4-1` | sahaprapañcakalpitaṃ hyanāmarūpavāstavam | saḥ prapañcakalpitaṃ hyanāmarūpavāstavam |
| `ranganathashtakam-11-1` | raṅgastotramidaṃ puṇyaṃ prātaḥkāle paṭhennaraḥ | raṅgtotramidaṃ puṇyaṃ prātaḥ kāle paṭhennaraḥ |
| `shiva-108-names-3-1` | bhavaḥ śarvas trilokeśaḥ śitikaṇṭhaḥ śivāpriyaḥ | bhavaḥ śastrilokeśaḥ śitikaṇṭhaḥ śivāpriyaḥ |
| `shiva-108-names-3-2` | ugraḥ kapālī kāmārir andhakāsurasūdanaḥ | ugraḥ kapālī kāmārira andhakāsurasūdanaḥ |
| `shiva-108-names-11-2` | śāśvataḥ khaṇḍaparaśur ajaḥ pāśavimocakaḥ | śāśvataḥ khaṇḍapaśuurajaḥ pāśa vimocakaḥ |
| `shiva-aparadha-1-3` | yadyadvai tatra duḥkhaṃ vyathayati nitarāṃ śakyate kena vaktum | yadyad vai tatrakhaṃ vyathayati nitarāṃ śakyate kena vaktum |
| `shiva-aparadha-2-3` | nānārogātiduḥkhādruditaparavaśaḥ śaṅkaraṃ na smarāmi | nānārogātiduḥkhād ruditapavaśaḥ śaṅkaraṃ na smarāmi |
| `shiva-aparadha-9-3` | unmanyāvasthayā tvāṃ vigatagatimatiḥ śaṅkaraṃ na smarāmi | unmanyāvasthayā tvāṃ vitagatimatiḥ śaṅkaraṃ na smarāmi |
| `shiva-mahimna-6-1` | ajanmāno lokāḥ kimavayavavanto’pi jagatām | ajanmāno lokāḥ kimavaya bhavavanto pi jagatām |
| `shiva-mahimna-11-2` | daśāsyo yadbāhūnabhṛta raṇakaṇḍūparavaśān | daśāsyo yadbāhūna bhṛta raṇakaṇḍūpavaśān |
| `shiva-mahimna-32-4` | tadapi tava guṇānāmīśa pāraṃ na yāti | tadapi tava guṇānāmeṣa pāraṃ na yāti |
| `shiva-manasa-puja-3-1` | chatraṃ cāmarayoryugaṃ vyajanakaṃ cādarśakaṃ nirmalam | ca chatraṃ cāmarayoryugaṃ vyajanakaṃ cādarśakaṃ nirmalaṃ |
| `shiva-manasa-puja-4-1` | ātmā tvaṃ girijā matiḥ sahacarāḥ prāṇāḥ śarīraṃ gṛham | ātvvaṃ girijāmatiḥ sahacarāḥ prāṇāḥ śarīraṃ gṛham |
| `shiva-manasa-puja-4-2` | pūjā te viṣayopabhogaracanā nidrā samādhisthitiḥ | pūjā te viṣayobhogaracanā nidrā samādhisthitiḥ |
| `shiva-manasa-puja-4-4` | yadyatkarma karomi tattadakhilaṃ śambho tavārādhanam | yadya yat karma karomi tat tadakhilaṃ śambho tavārādhanam |
| `shiva-raksha-p1-1` | oṃ asya śrīśivarakṣāstotramahāmantrasya yājñavalkya ṛṣiḥ | osya śrīśivarakṣā stotra mahāmantrasya yājñavalkya ṛṣiḥ |
| `sita-rama-stotram-10-1` | anena stauti yaḥ stutyaṃ rāmaṃ sītāṃ ca bhaktitaḥ | anena stautiytutyaṃ rāmaṃ sītāṃ ca bhaktitaḥ |
| `subrahmanya-bhujangam-28-2` | yajanto namantaḥ stuvanto bhavantaṃ smarantaśca te santu sarve kumāra | yajanto namanttuvanto bhavantaṃ smarantaśca te santu sarve kumāra |
| `surya-108-names-2-1` | pṛthivy āpaś ca tejaś ca khaṃ vāyuś ca parāyaṇam | pṛthivī āpaśca tejaśca khaṃ vāyuśca parāyaṇam |
| `surya-108-names-4-1` | vaidyuto jāṭharaś cāgnir aindhanas tejasāṃ patiḥ | vaidyuto jāṭharaścāgniraaindhanastejasāṃ patiḥ |
| `vishnu-100-names-2-2` | avyaktaṃ śāśvataṃ viṣṇum anantam ajam avyayam | avyaktaṃ śāśvataṃ viṣṇumanantaṃ majaṃmavyayam |
| `vishnu-100-names-7-2` | vareṇyaṃ varadaṃ viṣṇum ānandaṃ vasudevajam | vareṇyaṃ varadaṃ viṣṇuṃnandaṃ vasudevajaṃ |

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
