# Sync

How it works is described in `app/sync/engine.ts`. Test it with `npm run test:sync`, which needs Java 21 or newer and starts
the Firebase emulator by itself.

## What syncs

| Syncs | Stays on the device |
|---|---|
| Lessons, reviews, full readings, reciting by heart, going on into the next verse, lessons on a script, finished japa rounds | Unfinished japa rounds and the chosen name, and the verse and minutes chosen for quiet sitting |
| Favourites, and finished lessons on sounds and letters | Private notes on verses |
| Playlists, and where listening stopped in each text | Speed, repeats, pauses and what was last chosen in Listen |
| Reading place, Ekadashi reading place and view, Smarta or Vaishnava | Verses the learner pasted |
| Reading vows, with the reason the learner wrote | The chosen city and the birth star |
| Display settings, including the script | Recordings, saved audio, the speech model, answers from review mode |

Pages keep favourites, playlists and places in the browser's own storage. `app/carry` compares that with the saved progress and
copies changes both ways. To make something new sync, add it to `app/carry/browser.ts`, and call `noteChange()` after saving it.
Something with one value also goes in `single` in `app/carry/reconcile.ts`. The access rules allow 100 settings in all, so
anything there can be many of is saved as an event instead. Neither needs new rules.

Each text has a listening place of its own (`listening/<text id>`), so two devices never lose each other's places.

Places are sent every 10 seconds while they move, and when the page is hidden. Other changes are sent after about 3 seconds. A device
looks for changes when it is opened, when someone comes back to it, and every 5 minutes.

Reading one part of a reading that was shared out is saved as an event too, so it syncs like a lesson.

When a reading place comes from another device, Read offers to go there and never moves by itself. The offer lasts until it is
answered or the tab is closed, also through a reload.

Deleting all data on one device deletes what syncs from the others. Notes on the others stay.

## Publishing the access rules

Do this after every change to `firestore.rules`. Merging the file does not publish it.

1. Open the [Rules page](https://console.firebase.google.com/project/shloka-path/firestore/databases/-default-/rules).
2. Select everything in the editor and delete it.
3. Paste the whole of [`firestore.rules`](../firestore.rules).
4. Choose **Publish**, and check that the newest entry on the left has the current time.

An older version can be brought back from the list on the left.

Published: 2026-12-21, the first version.
