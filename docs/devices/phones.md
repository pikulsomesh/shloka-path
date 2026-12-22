# Phones: Android and iPhone

What someone gets on a phone, why, and what is still untried. Shared rules are in [devices.md](../devices.md), install steps in [installing.md](../installing.md).

## The same on both

- **Layout:** the menu is at the bottom, within reach of the thumb. Each quarter of a verse has its own row, up to 40rem wide. On its side, a phone gets half a verse on each row, and the menu scrolls away on very short screens.
- **Sizes tested:** 412 px wide on every change. `devices.yml` adds 320, 360 and 448 px, and 860 by 360 on its side. The common sizes are in [devices.md](../devices.md). The Pixel 10 Pro XL is listed at [414 by 921](https://screensizechecker.com/devices/android-viewport-sizes), and "Display size" in Android changes that.
- **Input:** nothing needs hovering or a long press. Swiping changes the verse on the page for one verse. A swipe from the edge of the screen is left to the phone.
- **Screen:** the full reading asks the phone to keep the screen on.

## Android phones

- **First browsers:** Chrome, then Samsung Internet. Both are built on the same engine.
- **Installing:** Chrome gives the app its own install button. Samsung Internet does not always do so, and its steps are shown instead.
- **Saved data:** an origin may use up to [60% of the disk](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). The app asks the browser to keep its data. Chrome decides without asking the reader. Chrome and Samsung Internet do not share progress.
- **Sound:** Listen uses the phone's own media controls. A test with a locked phone is still to be done.

## iPhone

- **Every browser uses Safari's engine** in most countries, so limits are mostly the same in Chrome.
- **Installing first matters most here.** Safari may delete saved progress after seven days of use without a visit, and the installed app does not share progress with Safari. That is why the iPhone guide begins with this.
- **Space:** from version 17, up to about 60% of the disk, also when installed ([WebKit](https://webkit.org/?p=14403)).
- **Sound with the screen off:** installed apps can play on since iOS 15.4 ([198277](https://bugs.webkit.org/show_bug.cgi?id=198277)). An open report says that the next clip does not start in the background, in iOS 16 and 17 ([261858](https://bugs.webkit.org/show_bug.cgi?id=261858)). Listen plays one clip for each verse, so chanting may stop after a verse. Whether current versions still do this is unknown. The report says that an ordinary Safari tab is not affected, so the guide suggests Safari for listening with the screen off.
- **Keeping the screen on:** works in installed apps from iOS 18.4 ([254545](https://bugs.webkit.org/show_bug.cgi?id=254545)).

## What was tried

| | In simulation | On a real phone |
|---|---|---|
| Recognition, guides, install steps | Chromium that gives the phone's name | No |
| Layout | Chromium. Safari's engine in `check` | No |
| Sound with a locked screen | Cannot be simulated | No |
| Installing, offline use after installing | No | No |
