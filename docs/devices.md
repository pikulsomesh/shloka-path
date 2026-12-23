# One app, fitted to each device

There is one app at one address. It recognises the kind of device it runs on and shows the install steps and advice for that kind. Its layout follows the window. Readers find the short version under Settings, "This device" (`#/devices`).

| Device | Details |
|---|---|
| Android phone, iPhone | [devices/phones.md](devices/phones.md) |
| iPad, Android tablet such as Galaxy Tab | [devices/tablets.md](devices/tablets.md) |
| Windows, Mac, Linux, Chromebook | [devices/computers.md](devices/computers.md) |
| Installing, on every device and browser | [installing.md](installing.md) |
| “Check my chanting” in Practise, and the speech trial page | [devices/speech.md](devices/speech.md) |

## Which devices people use

Worldwide, from StatCounter unless another source is named:

| | Share | Source |
|---|---|---|
| All | Phones 60.9%, computers 37.5%, tablets 1.6% | [November 2026](https://gs.statcounter.com/platform-market-share/desktop-mobile-tablet) |
| Browsers on phones | Chrome 71.3%, Safari 21.2%, Samsung Internet 3.0%, Opera 1.8% | [November 2026](https://gs.statcounter.com/browser-market-share/mobile/worldwide) |
| Browsers on computers | Chrome 67.7%, Edge 12.6%, Safari 7.6%, Firefox 5.6% | [November 2026](https://gs.statcounter.com/browser-market-share/desktop/worldwide) |
| Browsers on tablets | Chrome 53.0%, Safari 30.6%, "Android" 12.3%, Samsung Internet 1.5% | [September 2026](https://gs.statcounter.com/browser-market-share/tablet/worldwide) |
| Tablet makers | Apple 47.0%, Samsung 27.1%, Amazon 8.7%, Xiaomi 3.6%, Lenovo 2.3% | [November 2026](https://gs.statcounter.com/vendor-market-share/tablet/worldwide) |
| Computer systems | Windows 76.0%, Apple 16.1% (listed as OS X and macOS), Linux 6.1%, ChromeOS 1.8% | [November 2026](https://gs.statcounter.com/os-market-share/desktop/worldwide/) |
| Phone screens | 414 by 896: 13.4%. 360 by 800: 7.5%. 384 by 832: 7.1%. 390 by 844: 6.1% | [September 2026](https://gs.statcounter.com/screen-resolution-stats/mobile/worldwide) |
| Tablet screens | 768 by 1024: 8.1%. 800 by 1280: 7.9%. 1280 by 800: 7.9%. 820 by 1180: 5.1%. 810 by 1080: 5.0% | [September 2026](https://gs.statcounter.com/screen-resolution-stats/tablet/worldwide) |

Best-selling phones, April to June 2026: iPhone 17, 17 Pro Max, 17 Pro, Galaxy S26 Ultra, Galaxy A07, Galaxy A17 5G, iPhone 17e, Galaxy A17 4G, Galaxy S26, iPhone 16 ([Counterpoint, through 9to5Mac](https://9to5mac.com/2026/08/26/counterpoint-iphone-17-topped-worldwide-smartphone-sales-during-q2/)).

Computers shipped, July to September 2026: Lenovo 27.1%, HP 18.7%, Dell 13.7%, Apple 10.5%, ASUS 8.5%, Acer 7.0% ([Gartner](https://www.gartner.com/en/newsroom/press-releases/2026-10-12-gartner-says-worldwide-pc-shipments-declined-22-point-4-percent-in-third-quarter-of-2026-as-component-cost-inflation-raised-asps)). The maker does not change what a browser can do, so Windows computers share one guide.

These figures describe the world, not the readers of this app. The app does not count its readers.

**Order of work:** Pixel 10 XL and Mac Mini M2 first, then Galaxy phones, iPhone, iPad, Galaxy Tab, Windows and Linux.

## The kinds, and what each one changes

| | Android phone | Android tablet | iPhone | iPad | Windows, Linux, Chromebook | Mac |
|---|---|---|---|---|---|---|
| Install | From the browser's menu, or the app's own button in Chrome | As the phone | Share, Add to Home Screen | As the iPhone | From the address bar, or the app's own button in Chrome and Edge | As Windows. In Safari, Add to Dock |
| Progress in the installed app | Shared with the browser | Shared | Separate | Separate | Shared | Shared. Separate for Safari |
| Browser may delete saved progress | When storage runs out | As the phone | In Safari after 7 days without a visit, unless installed | As the iPhone | When storage runs out | In Safari after 7 days without a visit. Whether the app in the Dock is exempt is not known |
| Help on the keyboard | No | Yes | No | Yes | Yes | Yes, with Command |

The seven days are days on which the browser is used, and tracking prevention has to be on, which is the default ([MDN](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). WebKit [exempts apps on the Home Screen](https://webkit.org/tracking-prevention/) and says nothing about the Dock. Settings warns about this only where it applies.

## Layout follows the window

No layout depends on the name of the device. An iPad in Split View and a narrow window on a laptop both need the layout of a phone.

| When | What |
|---|---|
| Under 48rem wide | Menu at the bottom |
| Main pointer is a finger, at least 46rem wide and 30rem high | Tablet layout |
| From 68rem wide | Two columns in Read, and pages up to 72rem wide |

## How the device is recognised

`app/lib/device.ts` has no other dependencies and is tested with real browser names. `app/lib/this-device.svelte.ts` holds the answer for the running app: `thisDevice.now` gives `kind`, `system`, `browser` and `insideApp`. Do not write a second one.

1. The browser's own name (user agent) gives the system and the browser.
2. A "Mac" with a touch screen is an iPad.
3. A "Linux" whose main pointer is a finger, with nothing that can hover, is an Android device in desktop view. Chrome does this by default on tablets of 10 inches or more with 8 GB of memory ([Chrome](https://developer.chrome.com/blog/desktop-mode)).
4. An Android device is a phone if the browser says "Mobile". In desktop view, it is a phone if the shorter side of its screen is under 600 px, which is where Android draws the line.
5. Anything else is `unknown`: general install steps, the list of all guides, and no promises.

**Known gaps.** A Galaxy Tab in Samsung's or Android's desktop mode may look like a Linux computer. A mouse or keyboard cover alone should not cause this: Chrome still calls touch the main pointer ([source](https://github.com/chromium/chromium/blob/main/ui/base/pointer/pointer_device_android.cc), read by us but not tried). Browsers can be told to pretend. In both cases Settings, "This device" corrects it.

**Privacy.** All of this happens on the device. Nothing about it is sent, counted or synced. The correction is kept in `localStorage` as `shloka-path-device`, and "Delete my data" removes it.

## What was tried

Everything so far was tried with browsers that imitate a device. Nothing has been tried on a real one, and each guide in the app says so. When a device has been tried, change the row here and the sentence in `app/devices/DevicePage.svelte`.

| Device | In simulation | On a real device |
|---|---|---|
| Android phone | Yes | No |
| iPad and Android tablet layout | Yes, see the tablet guide | No |
| iPhone, iPad | Recognition and help in Chromium. Safari's engine runs in `check` and `devices.yml` | No |
| Windows, Mac, Linux | See the computer guide | No |

### To try on a real device, two minutes each

1. Open Settings and read "This device". Is it right? On a Galaxy Tab, try with and without the keyboard cover.
2. Follow the install steps shown under Help. Does each menu have the name given there?
3. Play a few verses in Listen, lock the screen, and wait for the next verse. Then use skip on the lock screen. On an iPhone or iPad do this in the installed app, wait until you hear the chanting before you lock it, and let it go on for more than five minutes, when the second long track begins. If it stops, note after how long.
4. Turn on flight mode and open the installed app.
