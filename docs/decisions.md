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
| 2026-12-21 | The opening and closing sections use the PDF's wording, and each line that reads differently in the open data records that reading | Default in the plan. Differences that are only spelling or spacing are not recorded |
| 2026-12-21 | The short refrains and the salutations "oṃ namo viṣṇave" and "oṃ namo bhagavate" are included, as entries of their own | They are printed in the PDF and recited. The open data has the refrains but not the two salutations |
| 2026-12-21 | Three irregular joins are listed by name in `tools/sandhi.ts`: vartatedaṃ, śiroru and the pause before oṃ | A general rule for them would let real mistakes through |
