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
| 2026-12-21 | Audio may be published | NVIDIA's BigVGAN-v2 code and weights are under the MIT licence, Vāgdhenu is Apache-2.0 and IndicF5 is MIT. None restricts the audio made with them |
| 2026-12-21 | Clips are stored in the `audio-v1` release under a name that includes part of their checksum, and `content/audio/clips.json` lists them | Remaking a clip cannot break a site built from an older list |
| 2026-12-21 | A clip passes screening with at most 6% wrong letters, the right number of syllables and no pause over 0.45 seconds | The listening model itself gets about 4% of letters wrong. A pass is a filter, so the clip stays unreviewed |
