# Computers: Windows, Mac and Linux

What someone gets on a laptop or desktop, why, and what has only been tried in simulation. Steps for installing are in [installing.md](../installing.md).

## Which computers this is made for

Worldwide use, from StatCounter:

| | Share | Source |
|---|---|---|
| Screens | 1920 by 1080: 32.2%. 1536 by 864: 8.9%. 1366 by 768: 7.2%. 1280 by 720: 4.6% | [November 2026](https://gs.statcounter.com/screen-resolution-stats/desktop/worldwide/) |
| Browsers | Chrome 65.1%, Edge 14.6%, Safari 8.1%, Firefox 6.1% | [September 2026](https://gs.statcounter.com/browser-market-share/desktop/worldwide/) |

The sizes are what the browser reports, so they already include Windows' own enlarging: a 1920 by 1080 screen at 125% reports 1536 by 864. The browser's bars and the taskbar take more, so the tests use these windows:

| Window | Stands for |
|---|---|
| 1093 by 500 | 1366 by 768 at 125%, the smallest common case |
| 1280 by 580 | 1920 by 1080 at 150% |
| 1920 by 950 | 1920 by 1080 at 100%, or a Mac Mini on a full HD screen |

## The same on every computer

### Layout
The layout follows the width of the window, never the name of the device.

| Width | What changes |
|---|---|
| Under 48rem (768 px) | As on a phone, with the menu at the bottom. This is also what a narrow window beside another program gets |
| From 48rem | The menu is at the top |
| From 68rem (1088 px) | Read has two columns. Search stays in view at the right, with the contents below it. A clicked word opens there, and its verse stays where it was. In Listen the verse gets the wider column, so each half verse fits on one row and Play is in view without scrolling. Pages are up to 72rem wide |

Running text stays at 40rem, because longer rows are hard to follow. The full reading grows wider with larger letters.

The code is in `app/app.css` (`--page`), `app/pages/Read.svelte` and `app/player/Listen.svelte`.

### Keyboard and mouse
| Key | Does |
|---|---|
| Right and left arrow | Next and previous verse in Read, on the page for one verse, in the full reading and in Listen |
| Space | Play or pause in Listen |
| Ctrl K, or Command K on a Mac | Search, from any page with the menu |
| Tab, then Enter | Open a word |
| Escape | Close the word or the display choices |

Keys keep their usual meaning in a text field, a list, a group of choices and on a button. Help lists them under "Using the keyboard". The code is in `app/lib/keys.ts` and `app/player/keys.ts`.

Everything can be reached without a mouse, and nothing appears only when the pointer rests on it. A laptop with a touch screen gets the same layout, and its buttons are large enough for a finger. Drive mode is not offered to someone with a mouse and a wide window.

### Sound
The play, pause, stop and skip keys on the keyboard or on headphones control the chanting. The browser passes them on, and another program that plays sound may take them.

### Chanting made on the computer
Verses with no recording can be chanted by a voice that runs in the browser, after one download of about 315 MB. The code is in `app/device-voice`. It uses the graphics chip in Chrome and Edge, and the processor where the chip cannot be used. Safari and Firefox do not have it.

Measured in Chromium on a Mac Mini M2 with 40 different runs:

| Choice in Settings | Seconds of work for one second of chanting | Syllables that the listening program heard rightly |
|---|---|---|
| Best sound, the first choice | 2.2 | 338 of 348 |
| Quicker | 0.7 | 309 of 348 |

So "Best sound" waits between new verses on an M2, and "Quicker" keeps up. The next verses are made while one is playing, and a finished line is kept. 11 of the 29 extra mistakes of "Quicker" were in "jaya jaya jaya", which now always uses the whole recording. No person has compared the two. Windows and Linux are untried.

### The installed app
It has its own window. Opening it again brings that window forward, in browsers that support [launch handlers](https://developer.mozilla.org/en-US/docs/Web/API/Launch_Handler_API). In other browsers a second window may open. The title bar follows Day or Night, also when that differs from the computer's own setting.

### Printing
Read and the full reading print as dark text on white, without menus and buttons, and no verse is cut across two pages. The whole Sahasranama with meanings is about 39 A4 pages, and the full reading about 28.

Download or print makes a copy of any text or part of it: script, size of the letters, meanings, and full or small (A5) pages. The downloaded PDF and e-book are described in [downloads.md](../downloads.md). For the Print button, page numbers and the word "Unreviewed" at the foot of each page need a browser that can draw in the margin, such as Chrome or Edge 131 and later. The note on the first page prints everywhere. The code is in `app/booklet`.

### Letters
The app brings its own typefaces, so the marks and the Indian scripts look the same everywhere. A script other than Devanagari is downloaded when it is first chosen. Until then, or if that fails, the computer's own typeface is used.

## Windows

- **Letters if ours are missing:** [Nirmala UI](https://learn.microsoft.com/en-us/typography/font-list/nirmala-ui), which comes with Windows and has all the scripts that the app offers.
- **Display scaling:** 125% and 150% are common, and leave little height. That is why Play has to be in view in a window 500 px high.
- **Contrast themes:** the app uses the colours of the theme. Changed sounds get an outline instead of shading.
- **Saved data:** Chrome and Edge each keep their own. The installed app shares it with the browser that installed it.

## Mac

- **Letters if ours are missing:** the Kohinoor and Sangam typefaces of macOS.
- **Saved data:** Safari may delete what a site has saved after seven days of using Safari without opening the site ([MDN](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). For daily practice in Safari, turn on sync, or use Chrome. The app that Safari adds to the Dock keeps its progress and settings apart from Safari.
- **Keys:** Command takes the place of Ctrl.

## Linux

- **Letters if ours are missing:** the Noto typefaces, where the distribution includes them. Without them some scripts would show empty boxes until ours have loaded.
- **Installing:** Chrome or Edge. Firefox cannot install apps on Linux.
- **Saved data:** as in Windows.

## What was tried, and how

| | In simulation | On a real computer |
|---|---|---|
| Layout at the three window sizes | Chromium on Linux | No |
| Keys, search, printing | Chromium on Linux | No |
| Contrast theme | Chromium's stand-in for one, by eye | No |
| Devanagari, Telugu, Tamil and Odia at 100%, and Devanagari at 125% and 150% | Chromium on Linux, by eye | No |
| Edge, Firefox, Safari's engine, Windows, macOS | `devices.yml` runs the browser tests there, by hand or weekly | No |
| Installed window, media keys, title bar | No | No |

### To try on a real computer
Each takes a minute or two.

1. **Media keys.** Start Listen, switch to another program and press the play and skip keys. Try Chrome, Edge, Firefox, and Safari on a Mac.
2. **Installed window.** Install the app, start playing, and click its icon again. The same window should come forward and the sound should go on.
3. **Sharpness.** On a Windows laptop with an ordinary (not high-density) screen, look at the marks under the letters and at Devanagari.
4. **Touch laptop.** Check that it gets two columns in Read, and that a tap on a word opens it.
5. **Paper.** Print two pages from Read.
