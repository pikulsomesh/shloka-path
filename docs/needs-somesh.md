# Needs Somesh

Each item has exact steps. Nothing here stops other work unless it says so.

## Add the chanting clips to a release

This puts the chanting on the site. Claude may not create releases, so it needs you once.

1. Download `clips-1.zip` (about 20 MB) from the thread "Make chanting audio for every verse". Do not unpack it. On a Mac, Safari may unpack it by itself, so use Chrome.
2. Open <https://github.com/pikulsomesh/shloka-path/releases/new?tag=audio-v1&title=Chanting%20clips>.
3. If the tag `audio-v1` is not chosen already, open the tag menu, type `audio-v1` and choose **Create new tag**.
4. Drag `clips-1.zip` into the box marked **Attach binaries**, and wait until it has finished uploading.
5. Untick **Set as the latest release** if it is shown, then choose **Publish release**.
6. Say so in the thread. Claude then checks the file and publishes the site. You can delete the zip from your computer.

## Check breaks and audio (step D4)

Whenever it suits you. This only removes "unreviewed" labels and holds nothing up.

1. Open <https://pikulsomesh.github.io/shloka-path/#/review>, or **Settings** > **Check breaks and audio**.
2. For each item choose **Approve**, **Correct** or **Leave a note**. Uncertain and long words come first. You can stop at any time.
3. Choose **Save review file** and attach the file in the project chat.

Answers stay on the device you used until you hand over the file.

## Try sync with your own Google account

The tests use a stand-in for Google's window, so only you can check the real one. Do this once the site offers sync.

1. On your phone, open <https://pikulsomesh.github.io/shloka-path/#/settings>.
2. Under **Sync between your devices**, tap **Set up sync**, then **Sign in with Google**.
3. Do the same on your laptop with the same account.
4. Finish one step of a verse on the phone. On the laptop, choose **Sync now** and open the same verse.
5. If you use an iPhone with the app on its home screen, try step 2 there too. That is the least certain case.

## Try the speech checking page on your phone, then record the trial

Nothing else waits for this. The page is not linked from the app.

1. On Wi-Fi, open <https://pikulsomesh.github.io/shloka-path/#/speech-test> and press **Download the model** (about 200 MB, once).
2. The page then finds the fastest setting for the phone by itself, which can take a minute. Press **Copy the timings** and paste them into the Claude project. Please do this step on the Mac too.
3. Tick **Keep my recordings on this device and put them in the results file**. If the scoring improves later, you will not have to record again.
4. Under **Say it well**, record the line shown, then press **Next line**. There are 20 lines, two for each shloka.
5. Choose **With a mistake** and do the same. The page shows which mistake to make. If you said something else, tap the syllables you got wrong.
6. Press **Save the results file** and add the file to the Claude project. It holds your voice, so never add it to this repository.

If the page reloads by itself, or will not record, note the phone model and what you had just pressed. A phone with little memory may not manage the model.
## Check breaks and audio (step D4)

Whenever it suits you. This only removes "unreviewed" labels and holds nothing up.

1. Open <https://pikulsomesh.github.io/shloka-path/#/review>, or **Settings** > **Check breaks and audio**.
2. For each item choose **Approve**, **Correct** or **Leave a note**. Uncertain and long words come first. You can stop at any time.
3. Choose **Save review file** and attach the file in the project chat.

Answers stay on the device you used until you hand over the file.

## Done

- Step B1, protecting `main`: 2026-12-21.
- Step D2, the Firebase project and its access rules: 2026-12-21.
