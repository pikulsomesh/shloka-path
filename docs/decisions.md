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
| 2026-12-21 | Each shloka plays as one track, joined on the device from its line clips with the pauses built in | A phone may stop a page that goes quiet between clips. Chrome on Android also gives no lock-screen controls to sounds under five seconds |
| 2026-12-21 | The pause for repeating aloud lasts as long as the line took to hear, plus a tenth and a breath | It then suits every line and follows the chosen speed |
| 2026-12-21 | Clips that failed their check, or no longer match the text, are passed over | Hearing a wrong line would teach a mistake |
| 2026-12-21 | Until any chanting exists, Listen and Drive play soft test tones, one for each syllable, and say so | The player can be tried on a phone now, and nobody can mistake the tones for chanting |
| 2026-12-21 | The saved copy opens first, and a new version is offered with a Reload button instead of reloading by itself | It opens at once on a poor connection, the page and its scripts always match, and a recitation is never interrupted. See `docs/offline.md` |
| 2026-12-21 | Audio is saved only when the learner asks | It is by far the largest download, and may be on mobile data |
| 2026-12-21 | Ekadashi dates are calculated ahead of time, up to 2040, and saved in `content/ekadashi/dallas.json` | The app stays small and works offline, and every date can be checked. The rules and their limits are in `docs/ekadashi.md` |
| 2026-12-21 | Ekadashi mode has its own view setting and always starts as "easy to say" | The plan asks for that default, and the main reader may be set to another view |
| 2026-12-21 | Corrections to the scanned commentary are kept as a separate list, in `content/corrections/sastry.json`, and applied on import | Each change stays visible with its reason, and the source text can be compared with the original |
| 2026-12-21 | Where the sources have different words, the name verses print the PDF's word and keep the open data's beside it. Spelling follows the usual standard | The plan names the PDF as the guide for wording. Every difference is in `docs/variants.md` |
| 2026-12-21 | A name keeps its number when its word or place differs. The PDF's order gives 478, 481, 479, 480 in verse 51 and 642, 644, 643 in verse 69 | The meanings and commentary are linked by number |
| 2026-12-21 | Where the printed word differs from the one that Sastry translates, a short meaning of our own comes first, marked "editorial" in the data | Sastry's heading would describe a different word |
| 2026-12-21 | The opening and closing sections use the PDF's wording, and each line that reads differently in the open data records that reading | Default in the plan. Differences that are only spelling or spacing are not recorded |
| 2026-12-21 | The short refrains and the salutations "oṃ namo viṣṇave" and "oṃ namo bhagavate" are included, as entries of their own | They are printed in the PDF and recited. The open data has the refrains but not the two salutations |
| 2026-12-21 | Three irregular joins are listed by name in `tools/sandhi.ts`: vartatedaṃ, śiroru and the pause before oṃ | A general rule for them would let real mistakes through |
| 2026-12-21 | Reading marks: hyphens, a row for each quarter verse, a line under long vowels, and shading where words change each other's sounds | They help reading aloud. The shading is worked out by lining up the printed line with the separate words, so it needs no extra data, and it is as unreviewed as the word splits. One setting turns the underlines and shading off |
| 2026-12-21 | Accessibility is checked with axe on every page, in day and night colours and both scripts | It catches weak contrast and missing labels before they go live. It is used only in tests and is not part of the app |
| 2026-12-21 | Tapping "Finish the reading" is what ends a full reading, and "Close" keeps the place | It is the learner's own statement, like the self-ratings |
| 2026-12-21 | The commentary is a separate file that is loaded when somebody opens a name | It is about a quarter of the first download and few visits need it. It is still saved for use without a connection |
| 2026-12-21 | Verses far from the screen are laid out only when they come near it, except in browsers without scroll anchoring | Long pages open and change view faster. Without anchoring, the text would jump when scrolling up |
| 2026-12-21 | The Lalitā Sahasranāma follows the page on Sanskrit Wikisource, with its typing slips corrected. Another Wikisource copy was left out because it seems to come from sanskritdocuments.org | The licence allows it, and every change is listed in `docs/variants-lsn.md` |
| 2026-12-21 | Its names are divided and numbered as Bhāskararāya does, so tat, tvam and ayī are three names | His is the commentary that the usual count of 1,000 follows |
| 2026-12-21 | Its meanings are our own short ones | No translation with a clear licence was found |
