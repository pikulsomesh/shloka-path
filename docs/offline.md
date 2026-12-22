# Offline use and updates

## What is kept on the device

| What | Where | Removed when |
|---|---|---|
| The app and the whole text | Cache `shloka-path-app-<version>`, one per release | Three newer releases have been saved |
| Audio | Cache `shloka-path-audio`, saved from Settings | The learner removes it, or saves audio again after a clip was remade or dropped |
| The typeface of a chosen script, and the meanings and menus in a chosen language | Cache `shloka-path-fonts`, saved when the script or language is chosen | A release brings a newer file of the same font or translation |
| The long books, such as the Padma Purāṇa | Cache `shloka-path-fonts`. A file is saved when one of its chapters is opened, and a whole book or one part when the reader asks | A release brings a newer file of the same chapters, or the reader removes it |
| The computer voice for verses without a recording | Cache `shloka-path-voice-<version>`, about 315 MB on a computer, downloaded only when the reader asks | "Remove the voice" in Settings, or "Delete my data" |
| Chanting that this voice has made | Cache `shloka-path-made`, up to 150 MB | The oldest go first when it is full. All of it goes with the voice |
| Progress and settings | IndexedDB and `localStorage` | Never by an update |

## Rules the service worker keeps

`tools/build-sw.mjs` writes `dist/sw.js` from `tools/sw-template.js` with the SHA-256 of every file.

1. **A release is saved whole or not at all.** Every file is checked against its SHA-256. If the server is still handing out a file from the previous release, saving fails, the current release stays in use, and the browser tries again at a later visit.
2. **The page and its scripts come from the same release.** The saved copy opens first, also when there is a connection.
3. **An old copy cannot get stuck.** The browser looks for a new `sw.js` at each visit, whatever state the app is in, and a new release takes over as soon as it is saved. A release that cannot even start is still replaced.
4. **Nobody is interrupted.** An open page keeps running and offers a Reload button. Two earlier releases are kept so that such a page can still load its files.
5. **Unchanged files are not downloaded again.**
6. **Lost files are replaced.** At each start the page checks that a saved release is there. If it is gone, the worker saves it again, and only then does the app say that it works offline.
7. **No visit hangs during an update.** While Chrome replaces one worker with the next, it can stop the old one without answering a page that is just opening. The worker therefore registers routes (`addRoutes`) with which the browser takes the page and its files from the cache by itself. Browsers without `addRoutes` still ask the worker.

The practical effect: after a release, the first visit shows the previous version with the Reload button, and the next one shows the new version.

## Adding large files

The build fails if every visitor would have to download more than 15 MB. Files in `audio/` and `.wasm`, `.onnx` and `.map` files are left out of the automatic download. So are the fonts for the other Indian scripts, which are listed by name in `tools/build-sw.mjs`, and the translations, whose names begin with `meanings-`. The long books, whose names begin with `book-`, are left out as well. Audio addresses come from `clipUrl()` in `app/offline/audio.ts`, which adds part of the clip's SHA-256, so a remade clip is never mistaken for the old one.

## Limits

Browsers may clear a site's data when space runs low, and Safari may do so after a week without a visit unless the app is on the Home Screen. The app can ask for it to be kept (`keepData()` in `app/offline/storage.ts`), but the browser decides. Exported or synced progress is the only safe copy.

`tests/browser/offline.spec.ts` tests all of this in Chromium. Safari on iPhone still needs a check by hand.
