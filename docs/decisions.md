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
| 2026-12-21 | An answer in review mode counts only while the content says exactly what the reviewer saw | A later edit then puts the item back in the list, and a check fails if a verse says "approved" without a matching answer in `content/review/decisions.json` |
| 2026-12-21 | A verse's breaks are approved when every line has been approved as a whole. Uncertain and long words are asked about first, on their own | Approving a line takes one tap, and nothing in it is skipped |
| 2026-12-21 | Approving a split leaves its confidence level alone | Confidence describes the evidence, and approval says who checked it |
| 2026-12-21 | Each shloka plays as one track, joined on the device from its line clips with the pauses built in | A phone may stop a page that goes quiet between clips. Chrome on Android also gives no lock-screen controls to sounds under five seconds |
| 2026-12-21 | The pause for repeating aloud lasts as long as the line took to hear, plus a tenth and a breath | It then suits every line and follows the chosen speed |
| 2026-12-21 | Clips that failed their check, or no longer match the text, are passed over | Hearing a wrong line would teach a mistake |
| 2026-12-21 | Until any chanting exists, Listen and Drive play soft test tones, one for each syllable, and say so | The player can be tried on a phone now, and nobody can mistake the tones for chanting |
| 2026-12-21 | Ekadashi dates are calculated ahead of time, up to 2040, and saved in `content/ekadashi/dallas.json` | The app stays small and works offline, and every date can be checked. The rules and their limits are in `docs/ekadashi.md` |
| 2026-12-21 | Ekadashi mode has its own view setting and always starts as "easy to say" | The plan asks for that default, and the main reader may be set to another view |
