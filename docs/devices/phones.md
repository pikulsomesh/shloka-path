# Phones: Android and iPhone

What someone gets on a phone, why, and what is still untried. Shared rules are in [devices.md](../devices.md), install steps in [installing.md](../installing.md).

## The same on both

- **Layout:** the menu is at the bottom, within reach of the thumb. Each quarter of a verse has its own row, up to 40rem wide. On its side, a phone gets half a verse on each row, and the menu scrolls away on very short screens.
- **Edges of the screen:** text keeps clear of the camera on either side when the phone is turned. The choices in Read stay below the clock. The menu stands above the gesture bar, and in Chrome it slides without the page being laid out again, as [Chrome asks](https://developer.chrome.com/docs/css-ui/edge-to-edge).
- **Sizes tested:** 412 px wide on every change, and 320, 323 (the outer screen of a Galaxy Z Fold), 360, 402 and 414 px and an iPhone 17 on its side in `phones.spec.ts`. `devices.yml` adds 320, 360 and 448 px, and 860 by 360 on its side. The common sizes are in [devices.md](../devices.md). The Pixel 10 Pro XL is listed at [414 by 921](https://screensizechecker.com/devices/android-viewport-sizes), and "Display size" in Android changes that.
- **Input:** nothing needs hovering or a long press. Swiping changes the verse on the page for one verse. A swipe from the edge of the screen is left to the phone.
- **Screen:** the full reading asks the phone to keep the screen on.

## Android phones

- **First browsers:** Chrome, then Samsung Internet. Both are built on the same engine.
- **Installing:** Chrome gives the app its own install button. Samsung Internet does not always do so, and its steps are shown instead.
- **Saved data:** an origin may use up to [60% of the disk](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). The app asks the browser to keep its data. Chrome decides without asking the reader. Chrome and Samsung Internet do not share progress.
- **Chanting made on the phone:** offered in Chrome and other Chromium browsers with 4 GB of memory and four processor cores or more. It uses the processor, with the shorter settings of the voice's own trial page for phones. Its maker measured [about 15.5 seconds for a verse of 7.6 seconds](https://github.com/hemanth/sanskrit-tts-web/blob/main/benchmark.md) on a Pixel 10 Pro XL, so there are waits between new verses. Our version is untried on a real phone.
- **Sound:** Listen uses the phone's own media controls. A test with a locked phone is still to be done. Spoken meanings stop with the screen: Chrome speaks only while the app can be seen ([source](https://chromium.googlesource.com/chromium/src/+/main/content/browser/speech/tts_environment_android_impl.h)). The chanting goes on without them.

## iPhone

- **Every browser uses Safari's engine** in most countries, so limits are mostly the same in Chrome.
- **Installing first matters most here.** Safari may delete saved progress after seven days of use without a visit, and the installed app does not share progress with Safari. That is why the iPhone guide begins with this.
- **Chanting made on the device:** not offered. Safari gives a page less memory than this voice needs, and nobody has tried it. Recorded chanting works.
- **Space:** from version 17, up to about 60% of the disk, also when installed ([WebKit](https://webkit.org/?p=14403)).
- **Sound with the screen off:** installed apps can play on since iOS 15.4 ([198277](https://bugs.webkit.org/show_bug.cgi?id=198277)). An open report says that the next clip does not start in the background, in iOS 16 and 17 ([261858](https://bugs.webkit.org/show_bug.cgi?id=261858)). The report says that an ordinary Safari tab is not affected, so the guide suggests Safari if the chanting stops.
  - **What other developers found:** the app's sound is closed when a track plays to its *end* in the background, not when it is paused or moved ([Andy Yeung](https://amsyn.org/articles/iphone-music-pwa-lock-screen-playback), and a [report from Safari 27](https://github.com/ChadFarrow/boostmebitch/pull/651)). Apple has not confirmed this.
  - **What Listen does on an iPhone or iPad:** it joins about five minutes of verses into one track. Repeats, starting again and the change to the next track happen in the silence half a second before the end, so no track ends while more is to come. The buttons for the lock screen are set again whenever sound begins.
  - **State:** untested on a real iPhone or iPad. In Chromium that was told it is an iPhone, and in WebKitGTK, a relative of Safari for Linux, ten verses played as one track without an end, and the lit words matched. Other devices keep one track for each verse.
  - **Spoken meanings and the drone:** Safari stops the device's voice when the screen goes off ([report](https://weboutloud.io/bulletin/speech_synthesis_in_safari/)), so the meanings are passed over until it is on again. Whether the drone goes on with the screen off, and whether iOS lowers the chanting while the voice speaks, is untested.
- **Keeping the screen on:** works in installed apps from iOS 18.4 ([254545](https://bugs.webkit.org/show_bug.cgi?id=254545)).

## What was tried

| | In simulation | On a real phone |
|---|---|---|
| Recognition, guides, install steps | Chromium that gives the phone's name | No |
| Layout | Chromium. Safari's engine in `check` | No |
| Camera, clock and gesture bar | Chromium with the edges imitated, on 12 pages and 11 phones: see below | No |
| Speed | Chromium slowed to a low-cost phone and to a recent one | No |
| Sound with a locked screen | Cannot be simulated | No |
| Installing, offline use after installing | No | No |

## Phones that were imitated

Sizes are in CSS pixels, with the edges each system keeps for itself. They come from public lists of screen sizes, not from Samsung or Google.

| Phone | Upright | Notes |
|---|---|---|
| Galaxy Z Fold, outer screen | 323 by 792 | The narrowest. The three choices in Read use smaller letters to stay in one row |
| Small Android phone | 320 by 640 | As the Fold |
| Galaxy S26 class | 360 by 780 | Also on its side |
| Galaxy A07 and A17 class | 360 by 800 | With the older row of three buttons, 48 px high |
| iPhone SE | 375 by 667 | Clock 20 px, no gesture bar |
| iPhone 17 and 17 Pro | 402 by 874 | Clock and camera 62 px, also on its side |
| Pixel 10 Pro XL class | 414 by 921 | Also on its side |
| iPhone 17 Pro Max | 440 by 956 | Clock and camera 62 px |

## Speed on a slow phone and a recent one

Measured on 2026-12-21 in Chromium, middle of three runs, first with the app as it was and then after the speed work. The slow phone is a processor slowed six times, the recent one 1.5 times. Both loaded over 1.6 Mbit/s.

| | Slow phone | Recent phone |
|---|---|---|
| First visit | 2.0 s, now 1.8 s | 1.8 s, now 1.5 s |
| Opening Read | 2.0 s, now 1.2 s | 0.6 s, now 0.2 s |
| Changing to By meaning | 1.5 s, now 0.3 s | 0.3 s, now 0.1 s |
| Opening the full reading | 1.7 s, now 0.5 s | 0.3 s, now 0.2 s |

A first visitor also sees the welcome from `index.html` while the app itself loads. On the slow phone with all eight texts in, on 2026-12-22, it appears after 0.6 s and the app is ready after 2.6 s. Before, the screen stayed empty until then.

With the long books and the whole Gītā in, the same first visit had grown to 4.5 s. Since then the app starts with the Viṣṇu Sahasranāma and a short outline of every other text, and fetches words, pages and lists of clips when they are first needed. A first visit then takes 2.5 s, over HTTP/2 as on GitHub Pages:

| Slow phone, 2026-12-22 | All texts at the start | Fetched when needed |
|---|---|---|
| First visit, until the app is ready | 4.5 s | 2.5 s |
| First download, compressed | 671 KB | 341 KB |
| First visit straight to a chapter of the Mahābhārata | 7.2 s | 5.1 s |
| First search | 3.6 s | 2.4 s |

With 114 short texts, the Library and the voice on the device in, the same measurement gave 6.0 s with the texts at the start and 3.2 s with them fetched when needed. The first search went from 9.8 s to 3.5 s.

Later visits need no network: the short texts and all pages are saved on the device after the first one. Search needs the words of every text, so a search made at once after a first visit has to wait for them, and shows what it finds meanwhile.

An iPhone gets the quicker opening of long texts from Safari 27. Older versions lay out the whole text at once, because they would otherwise jump while scrolling ([release notes](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes)).
