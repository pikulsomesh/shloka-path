# Installing on each device

Home has an “Install the app” button below the name of the day (`app/help/InstallButton.svelte`). It opens the browser’s install window, or this page where the browser offers none. The Help page (`#/help/install`) shows only the steps for the reader's own device and browser. The code is `app/lib/device.ts` (what the reader is using) and `app/help/guides.ts` (the steps). Tests: `tests/unit/install.test.ts` and `tests/browser/install.spec.ts`.

| Device | Browser | Way to install | Install button in the app | Source, read December 2026 |
|---|---|---|---|---|
| Android phone or tablet | Chrome | Three dots, Install and create shortcut, Install | Yes | [Google](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en) |
| Android phone or tablet | Samsung Internet | Menu, Add page to, Home screen | Only if the browser offers it. [Some versions do not](https://forum.developer.samsung.com/t/in-android-samsung-internet-browser-of-version-27-x-not-fired-befo/38806) | [Gauging Gadgets](https://gauginggadgets.com/how-to-add-website-to-home-screen-on-samsung/), not Samsung itself |
| Android phone or tablet | Firefox | Three dots, Add to Home screen | No | [Mozilla](https://support.mozilla.org/en-US/kb/add-website-shortcut-your-home-screen-android) |
| iPhone | Safari | Share, Add to Home Screen | No | [MacRumors](https://www.macrumors.com/how-to/save-safari-bookmark-web-app-iphone-home-screen/) |
| iPad | Safari | Share at the top, Add to Home Screen | No | As iPhone. The place of the Share button was not confirmed |
| iPhone or iPad | Chrome | Share in the address bar, Add to Home Screen | No | [Google](https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DiOS) |
| Windows, Mac, Linux, Chromebook | Chrome | Install button in the address bar, or the menu | Yes | [Google](https://support.google.com/chrome/answer/9658361?hl=en) |
| Windows, Mac, Linux | Edge | Menu, More tools, Apps | Yes | [Microsoft](https://support.microsoft.com/en-us/edge/install-manage-or-uninstall-apps-in-microsoft-edge) |
| Windows | Firefox 143 or later | Web apps button in the address bar | No | [Mozilla](https://support.mozilla.org/en-US/kb/web-apps-firefox-windows) |
| Mac, Linux | Firefox | Not possible, so the page names another browser | No | As above |
| Mac (Sonoma or later) | Safari | File, Add to Dock | No | [Apple](https://support.apple.com/en-au/104996) |

Any other browser gets general steps, and is sent to Chrome or Safari if those do not work. A page opened inside another app, such as Instagram, is told to open in a browser first.

## Good to know

- On iPhone and iPad, and with Safari on a Mac, the installed app does not share progress or settings with the browser. The page says so before the steps.
- An iPad calls itself a Mac. It is recognised by its touch screen.
- An Android tablet in desktop view calls itself Linux. It is recognised by Samsung Internet, or by a finger being its main pointer. In Samsung's or Android's desktop mode that may fail, and Settings, "This device" corrects it. See [devices.md](devices.md).

## Not yet tried on real devices

All steps come from the pages above. The tests only pretend to be each browser. Menu names change, so try them on a real device when one is at hand, and correct `guides.ts` and this table together.
