# Sync

How it works is described in `app/sync/engine.ts`. Test it with `npm run test:sync`, which needs Java 21 or newer and starts
the Firebase emulator by itself.

## Publishing the access rules

Do this after every change to `firestore.rules`. Merging the file does not publish it.

1. Open the [Rules page](https://console.firebase.google.com/project/shloka-path/firestore/databases/-default-/rules).
2. Select everything in the editor and delete it.
3. Paste the whole of [`firestore.rules`](../firestore.rules).
4. Choose **Publish**, and check that the newest entry on the left has the current time.

An older version can be brought back from the list on the left.

Published: 2026-12-21, the first version.
