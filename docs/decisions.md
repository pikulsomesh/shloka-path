# Decisions

Newest last. Each entry says what was chosen and why.

| Date | Decision | Why |
|---|---|---|
| 2026-12-21 | App name: Shloka Path | Default in the plan |
| 2026-12-21 | Supported browsers: current Chrome on Android, Safari on iPhone, current desktop browsers | Default in the plan |
| 2026-12-21 | Reading order follows the Prapatti PDF where sources differ | Default in the plan |
| 2026-12-21 | Roman spelling uses plain e and o, with a setting for ē and ō | Default in the plan |
| 2026-12-21 | Ekadashi dates will be calculated for Dallas, with Smarta and Vaishnava dates where they differ | Default in the plan |
| 2026-12-21 | Anyone may suggest corrections through GitHub issues | Default in the plan |
| 2026-12-21 | The first commit, a two-line README, went straight to `main` | The repository was empty, and a pull request needs a branch to merge into. Everything after it goes through a pull request |
| 2026-12-21 | The service worker is written by hand, in `tools/sw-template.js` | It is about 50 lines, and the rule that an update never leaves an old copy stuck is easier to test |
| 2026-12-21 | Page addresses sit behind a `#` | They then work from a subfolder and offline with no server rules |
| 2026-12-21 | TypeScript 6 rather than 7 | The Svelte type checker calls its TypeScript 7 support experimental |
| 2026-12-21 | Texts live in `content/texts/<id>/`, and the app finds them by itself | A new text then needs no change to the code |
| 2026-12-21 | Features join the app through `app/<feature>/plugin.ts` | Several people can add screens at once without editing the same files |
| 2026-12-21 | Only Roman text is stored, and Devanagari is made from it | One copy cannot disagree with the other. A test checks that every line survives the change of script and back |
| 2026-12-21 | Word splits are checked by joining the parts back together with the rules in `tools/sandhi.ts` | It catches most slips in a split. It cannot tell which of two possible splits is meant, so uncertain ones are marked |
| 2026-12-21 | Pieces that are easy to say follow syllables of two to four beats, and may start with a consonant group that can start a Sanskrit word | Chanting the pieces in a row then gives the printed line |
| 2026-12-21 | The saved copy opens first, and a new version is offered with a Reload button instead of reloading by itself | It opens at once on a poor connection, the page and its scripts always match, and a recitation is never interrupted. See `docs/offline.md` |
| 2026-12-21 | Audio is saved only when the learner asks | It is by far the largest download, and may be on mobile data |
| 2026-12-21 | A new text is one plain file in `texts/`, which a job turns into content files inside the same pull request | It can be done from GitHub's website, needs no code change, and a person sees the draft before it goes live |
| 2026-12-21 | The job never divides compounds by meaning. It marks them low confidence, or medium when the division is copied from another text | A guess would look like an analysis |
| 2026-12-21 | A line with the wrong number of syllables stops a new text until a person corrects it or gives a reason | The job could write a reason by itself, but that would only hide the problem |
| 2026-12-21 | Each shloka plays as one track, joined on the device from its line clips with the pauses built in | A phone may stop a page that goes quiet between clips. Chrome on Android also gives no lock-screen controls to sounds under five seconds |
| 2026-12-21 | The pause for repeating aloud lasts as long as the line took to hear, plus a tenth and a breath | It then suits every line and follows the chosen speed |
| 2026-12-21 | Clips that failed their check, or no longer match the text, are passed over | Hearing a wrong line would teach a mistake |
| 2026-12-21 | Until any chanting exists, Listen and Drive play soft test tones, one for each syllable, and say so | The player can be tried on a phone now, and nobody can mistake the tones for chanting |
| 2026-12-21 | A new learner sees one card on Today, not a tour, and a Help page that Settings and the reader link to | Reading starts in one tap, and the explanations are there when they are wanted |
| 2026-12-21 | The pronunciation key gives near matches in English and says where customs differ (ṛ, jñ, ḥ) | No English word matches exactly, and a learner's teacher has the last word |
| 2026-12-21 | Ekadashi dates are calculated ahead of time, up to 2040, and saved in `content/ekadashi/dallas.json` | The app stays small and works offline, and every date can be checked. The rules and their limits are in `docs/ekadashi.md` |
| 2026-12-21 | Ekadashi mode has its own view setting and always starts as "easy to say" | The plan asks for that default, and the main reader may be set to another view |
| 2026-12-21 | Reading marks: hyphens, a row for each quarter verse, a line under long vowels, and shading where words change each other's sounds | They help reading aloud. The shading is worked out by lining up the printed line with the separate words, so it needs no extra data, and it is as unreviewed as the word splits. One setting turns the underlines and shading off |
| 2026-12-21 | Accessibility is checked with axe on every page, in day and night colours and both scripts | It catches weak contrast and missing labels before they go live. It is used only in tests and is not part of the app |
| 2026-12-21 | Each syllable is judged on four pieces of evidence: three readings of the sound, from cautious to eager, and how much better the expected syllable explains the sound than its closest rival | A clear mark needs all of them to agree. Anything else is "unclear". The numbers in `app/coach/score.ts` are first guesses until the stage 1 clips are measured |
| 2026-12-21 | Echo cancelling, noise reduction and automatic volume are all turned off when recording | They change the voice, and short breath sounds suffer most |
| 2026-12-21 | The speech trial is at `#/speech-test`, with no link to it, and says that its scores are unproven | Prof. Prathosh has not agreed to wider use yet |
| 2026-12-21 | In the trial, the 10 wrong shlokas have one set mistake in each half verse, printed on the page | The page then knows the right answer without asking. A tap corrects it if something else was said |
| 2026-12-21 | The listening model is timed on each device with 1 to 12 threads, and the fastest is kept | Phones and Macs mix fast and slow cores, so the best number cannot be guessed. A setting that changes what is heard is not used |
| 2026-12-21 | Threads are switched on with the `Document-Isolation-Policy` header, which the service worker adds only when the address has `?isolated` | It works in Chrome and Edge on Android, Windows, Mac and Linux, and leaves sign-in pop-ups working. Safari and Firefox need the older pair of headers, which blocks those pop-ups, so they get it only on this page and the app returns to its normal address afterwards |
| 2026-12-21 | The listening model runs on the processor, not the graphics chip | It is stored as 8-bit numbers, and ONNX Runtime Web 1.31 has no graphics version of that arithmetic. A graphics copy would be a new conversion of at least twice the size |
| 2026-12-21 | Saved progress is a history of tries that is only ever added to. Levels, reviews and streaks are worked out from it | Two devices can then be combined in any order, and nothing is counted twice |
| 2026-12-21 | The name verses come first on the learning path, and the opening and closing sections follow | They are what most learners come for. Any verse can still be opened at any time |
| 2026-12-21 | A shaky try finishes a step and a missed one does not | Learners keep moving, and difficult words come back in review anyway |
| 2026-12-21 | A word reviewed as easy moves to the next wait of 1, 3, 7, 14 or 30 days, a shaky one repeats its wait, and a missed one starts again | The plan gives the waits but not what each rating does |
| 2026-12-21 | A streak counts days with practice and allows 2 rest days in any 7 days | The plan allows rest days without giving a number |
| 2026-12-21 | Deleting data also removes it from any synced device, but importing a file brings it back | The learner chose both |
| 2026-12-21 | Search ignores accents and accepts regional spellings, such as bishnu, gyan, krushna and kesavan | Learners type names the way they say them at home. Exact spellings still come first, and all 1,000 names are tested |
| 2026-12-21 | The menu has five entries: Today, Read, Listen, Practise, Ekadashi. It sits at the bottom on phones. Settings is at the top right, and other pages are linked from Settings | Six or more entries wrapped onto two lines on a phone |
| 2026-12-21 | The full reading and Drive mode hide the menu | Nothing should compete with the text or the road |
| 2026-12-21 | App wording says "verse" everywhere, and "the full reading" for reading the whole text aloud | The screens used different words for the same thing |
| 2026-12-21 | The colours are built on orange and its shades, with green-blue only for the reading marks | Somesh asked for a calm, tropical palette based on orange, like their own site. A second colour keeps the marks from looking like links. All colours sit in `app/app.css` |
| 2026-12-21 | A learner's own verse is read on the device by the same program that drafts new texts, and is saved only in that browser | Nothing has to be sent anywhere, and better drafting improves both. The page offers no "Report a mistake" link, because that would put the learner's text in a public issue |
| 2026-12-21 | A pasted verse has no "By meaning" view | The program does not divide compounds, and a guess would look like an analysis |
| 2026-12-21 | A verse pasted on one line is put back into its lines only when a known metre fits exactly by length | Otherwise the app would be inventing line ends |
| 2026-12-21 | Tapping "Finish the reading" is what ends a full reading, and "Close" keeps the place | It is the learner's own statement, like the self-ratings |
| 2026-12-21 | An answer in review mode counts only while the content says exactly what the reviewer saw | A later edit then puts the item back in the list, and a check fails if a verse says "approved" without a matching answer in `content/review/decisions.json` |
| 2026-12-21 | A verse's breaks are approved when every line has been approved as a whole. Uncertain and long words are asked about first, on their own | Approving a line takes one tap, and nothing in it is skipped |
| 2026-12-21 | Approving a split leaves its confidence level alone | Confidence describes the evidence, and approval says who checked it |
| 2026-12-21 | Corrections to the scanned commentary are kept as a separate list, in `content/corrections/sastry.json`, and applied on import | Each change stays visible with its reason, and the source text can be compared with the original |
| 2026-12-21 | Where the sources have different words, the name verses print the PDF's word and keep the open data's beside it. Spelling follows the usual standard | The plan names the PDF as the guide for wording. Every difference is in `docs/variants.md` |
| 2026-12-21 | A name keeps its number when its word or place differs. The PDF's order gives 478, 481, 479, 480 in verse 51 and 642, 644, 643 in verse 69 | The meanings and commentary are linked by number |
| 2026-12-21 | Where the printed word differs from the one that Sastry translates, a short meaning of our own comes first, marked "editorial" in the data | Sastry's heading would describe a different word |
| 2026-12-21 | The opening and closing sections use the PDF's wording, and each line that reads differently in the open data records that reading | Default in the plan. Differences that are only spelling or spacing are not recorded |
| 2026-12-21 | The short refrains and the salutations "oṃ namo viṣṇave" and "oṃ namo bhagavate" are included, as entries of their own | They are printed in the PDF and recited. The open data has the refrains but not the two salutations |
| 2026-12-21 | Three irregular joins are listed by name in `tools/sandhi.ts`: vartatedaṃ, śiroru and the pause before oṃ | A general rule for them would let real mistakes through |
| 2026-12-21 | The commentary is a separate file that is loaded when somebody opens a name | It is about a quarter of the first download and few visits need it. It is still saved for use without a connection |
| 2026-12-21 | Verses far from the screen are laid out only when they come near it, except in browsers without scroll anchoring | Long pages open and change view faster. Without anchoring, the text would jump when scrolling up |
| 2026-12-21 | Search ignores accents and accepts regional spellings, such as bishnu, gyan, krushna and kesavan | Learners type names the way they say them at home. Exact spellings still come first, and all 1,000 names are tested |
| 2026-12-21 | The menu has five entries: Today, Read, Listen, Practise, Ekadashi. It sits at the bottom on phones. Settings is at the top right, and other pages are linked from Settings | Six or more entries wrapped onto two lines on a phone |
| 2026-12-21 | The full reading and Drive mode hide the menu | Nothing should compete with the text or the road |
| 2026-12-21 | App wording says "verse" everywhere, and "the full reading" for reading the whole text aloud | The screens used different words for the same thing |
| 2026-12-21 | Tapping "Finish the reading" is what ends a full reading, and "Close" keeps the place | It is the learner's own statement, like the self-ratings |
| 2026-12-21 | Sync keeps one Firestore record per practice day, and two devices combine by taking every event from both | A device only fetches and sends the days that changed, which stays far inside the free plan |
| 2026-12-21 | Sync uses the small "lite" Firestore library and syncs when the app opens, returns to view or reconnects, two seconds after a change, and every five minutes | Live updates would need a much larger library, and progress is already saved on the device |
| 2026-12-21 | Deleting data while signed in deletes it on every device. Deleting it while signed out affects only that device | Signing in again should never wipe an account by surprise |
| 2026-12-21 | Google is contacted only after "Set up sync" is tapped | The app promises no tracking |
| 2026-12-21 | The Firebase web configuration is in `app/sync/config.ts` | It is public by design. `firestore.rules` decides who can read what |
| 2026-12-22 | The name of the day follows the order of the text, starting with name 1 on 2026-12-21, and is the same for everyone | It needs no server, and after 1,000 days a reader has met every name |
| 2026-12-22 | Japa repeats a name or line exactly as the text has it. The app does not offer forms such as “oṃ viṣṇave namaḥ” for all 1,000 names | Those forms would be our own grammar, and nobody has checked them |
| 2026-12-22 | A finished round of japa is part of the synced progress and counts as a day of practice. An unfinished round stays on its device | Two devices counting the same round cannot be combined correctly |
| 2026-12-22 | The counting screen counts as the finger lands, and one count can be taken back | A thumb that slides a little would otherwise be missed, and nobody watches the screen during japa |
| 2026-12-21 | Seven more Indian scripts are written from the Roman text by rule, following ordinary print in each. Tamil uses raised numbers for missing sounds | One stored text cannot disagree with itself, and learners read what they know from books. The rules and what is lost are in `docs/scripts.md` |
| 2026-12-21 | The font of a script is downloaded and saved only when the script is chosen | Nobody needs more than one of the seven |
| 2026-12-22 | Favourites and notes stay in the browser and in the exported file, and are left out of sync | Notes can be private in a way that practice history is not, and the published Firestore rules stay as they are |
| 2026-12-22 | Importing a file never replaces a note. Where two notes on a verse differ, both are kept | Importing promises never to remove anything |
| 2026-12-22 | A shared verse says what is unreviewed, who wrote the meanings, the licence and where it came from. The learner's own note is never in it | The picture travels without the app around it, and CC BY-SA 4.0 asks for credit |
| 2026-12-22 | The picture to share is drawn on the device, always in day colours | Nothing about what someone reads is sent anywhere |
| 2026-12-22 | Today offers Read, Listen and Practise as three equal cards, and the main panel offers a lesson only to someone who has started one | Somesh asked for three modes that each work by themselves |
| 2026-12-22 | One script button stands wherever a verse is shown, besides the full choice in "Aa" and Settings | Changing the script should take one step |
| 2026-12-22 | New features join through slots in app/lib/plugin.ts and get no menu entry | Many features are being built at once, and the menu stays at five |
| 2026-12-21 | The Padma Purāṇa chapter is Uttara Khaṇḍa 40, the story of Saphalā Ekādaśī | It is about keeping Ekadashi, has 49 verses, and belongs to the next one, on 2 January 2027 |
| 2026-12-21 | Its text comes from Sanskrit Wikisource, whose site states CC BY-SA 4.0. The page names no printed edition, so its wording has not been compared with a book | It was the source found with a clear licence. Two doubtful words are marked low |
| 2026-12-21 | In that chapter, nasals inside a word follow the next sound (rājendra, not rājeṃdra) and kartt- is written kart-. Two words that the source runs together are printed apart, in verses 1 and 45. Other changes are recorded on the line | These are spelling habits of the printing and do not change the sound or the metre |
| 2026-12-22 | The app gives the time to break each Ekadashi fast, for Smartas and Vaishnavas | The time matters as much as the day, and the two rules differ. They match published times for Houston and Dallas. The rules and our own choices are in `docs/ekadashi.md` |
| 2026-12-22 | The Ekadashi guide gives customs side by side, each with its source, and never one rule for everyone | Families, teachers and temples differ, and the reader's own come first |
| 2026-12-22 | The guide shows both Smarta and Vaishnava dates and times until the reader picks one | We do not know which tradition a reader follows |
| 2026-12-22 | Its stories are short retellings in our own words, with a link to the chapter | The English translation they were checked against is under copyright |
| 2026-12-21 | The first Bhagavad Gītā chapters are 12 and 15, as two sections of one text, `gita` | They are short, with 20 verses each, and often recited whole. Other chapters can join later without changing any address |
| 2026-12-21 | The Gītā meanings are written for this app and labelled as unchecked | The translations that came with the open Sanskrit belong to named modern authors. Shri Purohit Swami’s, from 1935, may still be protected in the US |
| 2026-12-21 | The closing line of each Gītā chapter (iti śrīmadbhagavadgītāsu …) is left out for now | The open source does not have it, and no second source with a clear licence was found |
| 2026-12-21 | A word can be marked `apart` when a verse keeps two sounds unjoined against the usual rule. It must have a note, and `check` fails if nothing would have changed | Gītā 12.8 has mayyeva ata, and 15.3 has a single ch after a short vowel. Hiding this would teach a wrong rule |
| 2026-12-21 | The Venkatesha Suprabhatam prints the reading that most of five public copies share. Two quarters make one line | No copy has a licence that would make it the source. One line for each half verse matches the other texts and the audio clips |
| 2026-12-21 | Six joins in that text are listed by name in `tools/sandhi.ts`, where the copies leave the sounds unjoined at the pause between quarters | They are chanted with a pause there, and a general rule would let real mistakes through |
| 2026-12-21 | The Padma Purāṇa chapter is Uttara Khaṇḍa 40, the story of Saphalā Ekādaśī | It is about keeping Ekadashi, has 49 verses, and belongs to the next one, on 2 January 2027 |
| 2026-12-21 | Its text comes from Sanskrit Wikisource, whose site states CC BY-SA 4.0. The page names no printed edition, so its wording has not been compared with a book | It was the source found with a clear licence. Two doubtful words are marked low |
| 2026-12-21 | In that chapter, nasals inside a word follow the next sound (rājendra, not rājeṃdra) and kartt- is written kart-. Two words that the source runs together are printed apart, in verses 1 and 45. Other changes are recorded on the line | These are spelling habits of the printing and do not change the sound or the metre |
| 2026-12-21 | The Lalitā Sahasranāma follows the page on Sanskrit Wikisource, with its typing slips corrected. Another Wikisource copy was left out because it seems to come from sanskritdocuments.org | The licence allows it, and every change is listed in `docs/variants-lsn.md` |
| 2026-12-21 | Its names are divided and numbered as Bhāskararāya does, so tat, tvam and ayī are three names | His is the commentary that the usual count of 1,000 follows |
| 2026-12-21 | Its meanings are our own short ones | No translation with a clear licence was found |
| 2026-12-22 | Listen plays the whole text by default and continues where the listener stopped. Every other choice is folded away | Someone who only wants to hear the chanting needs one tap |
| 2026-12-22 | The sleep timer lets the verse finish, and is off again the next day | Chanting should not break off in the middle of a verse, and a forgotten timer would stop a later drive |
| 2026-12-22 | While a verse plays, the word being chanted lights up in every script. Word times come from our own clips, by two separate methods in `tools/timings/align.py`, and a line gets them only where both agree to 0.15 seconds on each word after the first. Other lines light up whole | A light on the wrong word would teach a mistake. The times are estimates that no person has checked |
| 2026-12-22 | In Listen and lessons a tapped word plays from there while its verse is on. In Read a tap still explains the word, and each recorded verse has a play button | One tap should not mean two things on the same page |
| 2026-12-22 | A list remembers its own speed, repeats and pauses, and lessons keep theirs apart too | Practising slowly should not slow down the next listening |
| 2026-12-22 | Learning by ear works with whole lines: a line is heard once and said twice, then the lines so far are said together | It follows the traditional way. Halves of a line can come once the timing of each word is known |
| 2026-12-22 | A new way of pausing starts the current verse again | A verse is one track, and the pauses are part of it |
| 2026-12-22 | A verse has a page of its own, opened from its number. A swipe that starts at the edge of the screen is left to the phone | Large type for one verse, and Back keeps working |
| 2026-12-22 | A second script can stand under each line, without reading marks. It is off at first | Marks on both lines would compete |
| 2026-12-22 | The installed app has shortcuts for its three ways in and the full reading. Sharing a verse into the app is left out for now | The shared text could reach GitHub when the app is not saved on the device yet |
| 2026-12-22 | The app gives the time to break each Ekadashi fast, for Smartas and Vaishnavas | The time matters as much as the day, and the two rules differ. They match published times for Houston and Dallas. The rules and our own choices are in `docs/ekadashi.md` |
| 2026-12-22 | Today offers Read, Listen and Practise as three equal cards, and the main panel offers a lesson only to someone who has started one | Somesh asked for three modes that each work by themselves |
| 2026-12-22 | One script button stands wherever a verse is shown, besides the full choice in "Aa" and Settings | Changing the script should take one step |
| 2026-12-22 | New features join through slots in app/lib/plugin.ts and get no menu entry | Many features are being built at once, and the menu stays at five |
| 2026-12-22 | Names are grouped by theme from their printed meaning and the commentary in the app, in `content/themes/vsn.json`. A name can be in several themes, and one that fits none is listed as such | A forced place would claim more than the source says. A short line gives the reason when the meaning alone does not show it, and the groupings stay unreviewed |
| 2026-12-22 | A name counts as repeated when its printed form is exactly the same, and the page shows the commentary's own words for each place | It needs no judgement of ours about whether two names mean the same |
| 2026-12-22 | Six short meanings from the 1927 translation are replaced by ours: names 64, 398, 436, 443, 844 and 898 | They do not fit the Sanskrit word, or are misspelt. The book's words are kept in `content/sources/vsn-name-meaning-edits.json` |
| 2026-12-22 | Verse 7 keeps trikakubdhāma until Somesh says which word they chant. `docs/variants.md` no longer calls the PDF's trikakuddhāma a spelling | It is a different word and sounds different |
| 2026-12-22 | Favourites and notes stay in the browser and in the exported file, and are left out of sync | Notes can be private in a way that practice history is not, and the published Firestore rules stay as they are |
| 2026-12-22 | Importing a file never replaces a note. Where two notes on a verse differ, both are kept | Importing promises never to remove anything |
| 2026-12-22 | A shared verse says what is unreviewed, who wrote the meanings, the licence and where it came from. The learner's own note is never in it | The picture travels without the app around it, and CC BY-SA 4.0 asks for credit |
| 2026-12-22 | The picture to share is drawn on the device, always in day colours | Nothing about what someone reads is sent anywhere |
| 2026-12-22 | The Ekadashi guide gives customs side by side, each with its source, and never one rule for everyone | Families, teachers and temples differ, and the reader's own come first |
| 2026-12-22 | The guide shows both Smarta and Vaishnava dates and times until the reader picks one | We do not know which tradition a reader follows |
| 2026-12-22 | Its stories are short retellings in our own words, with a link to the chapter | The English translation they were checked against is under copyright |
| 2026-12-22 | Install steps are chosen from the reader's device and browser, with a list to look up another device | One long page for all devices hid the steps that mattered. The table and its sources are in `docs/installing.md` |
| 2026-12-22 | The app gives the time to break each Ekadashi fast, for Smartas and Vaishnavas | The time matters as much as the day, and the two rules differ. They match published times for Houston and Dallas. The rules and our own choices are in `docs/ekadashi.md` |
| 2026-12-22 | Eight festival days are given for Dallas, each with what to read. Where the rule leaves two days open, both are shown, and Varāha and Hanumān Jayantī are left out | A guess would look like a fact. The rules, checks and doubts are in `docs/festivals.md` |
| 2026-12-22 | A verse has a page of its own, opened from its number. A swipe that starts at the edge of the screen is left to the phone | Large type for one verse, and Back keeps working |
| 2026-12-22 | A second script can stand under each line, without reading marks. It is off at first | Marks on both lines would compete |
| 2026-12-22 | The installed app has shortcuts for its three ways in and the full reading. Sharing a verse into the app is left out for now | The shared text could reach GitHub when the app is not saved on the device yet |
| 2026-12-22 | Install steps are chosen from the reader's device and browser, with a list to look up another device | One long page for all devices hid the steps that mattered. The table and its sources are in `docs/installing.md` |
| 2026-12-22 | From 68rem wide, Read has a second column with search, the contents and the word that was clicked. A phone or a narrow window keeps the old page | A wide window has room to show a word and its verse together |
| 2026-12-22 | The keys are the arrows, Space, Escape and Ctrl or Command with K. No single letters | A letter key can be set off by dictation, and would need a setting to turn it off |
| 2026-12-22 | Opening the installed app again on a computer brings its window forward | A second window would stop the sound and lose the place |
| 2026-12-22 | Listen does not offer Drive mode to someone with a mouse and a wide window. Its address still works | Nobody drives with a laptop |
| 2026-12-22 | Search reads every script the app can show, and puts the text being read first. Tamil is matched by rows of sounds, because it has one letter for k, kh, g and gh | Several texts number their verses from 1, so a bare number has to mean the open one |
| 2026-12-22 | Each kind of device gets its own setup for the listening model, and devices with 2 GB of memory or less are told "not on this device" | A failed 200 MB download is worse than a clear no. The rules and what is still unmeasured are in `docs/devices/speech.md` |
