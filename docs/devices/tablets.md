# Tablets: iPad and Samsung Galaxy Tab

How the app fits a tablet, what differs between the two, and what has been checked. Written 2026-12-22.

**Nothing here has been tried on a real tablet yet.** Every check so far was in a simulated window. The last section lists what needs a real one.

## Which windows get the tablet layout

The layout follows the window, never the name of the device. How the app recognises a device for install steps is in [devices.md](../devices.md). The layout is CSS only:

```css
@media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse)
```

| Condition | Why |
|---|---|
| Touch is the main way to point | A laptop with a mouse keeps the computer layout |
| At least 46rem (736 px) wide | An upright iPad mini, 744 px, is in. Half of a split 13-inch iPad, about 688 px, is out |
| At least 30rem (480 px) high | A phone on its side is wide enough but not high enough |

These are rem, so a browser set to letters twice as large gets the phone layout, where nothing is squeezed.
Upright or sideways then comes from `orientation`.

Sizes in CSS pixels, upright. The iPad sizes are from [a published list](https://screensizechecker.com/devices/ipad-viewport-sizes) that calls them unverified. The Galaxy Tab sizes are worked out from the screen's pixels at a scale of 2, and the owner can change that scale.

| Tablet | Size |
|---|---|
| iPad mini | 744 × 1133 |
| iPad, iPad Air 11-inch | 820 × 1180 |
| iPad Pro 11-inch | 834 × 1210 |
| iPad Air 13-inch, iPad Pro 13-inch | 1024 × 1366, 1032 × 1376 |
| Galaxy Tab S, 11-inch | about 800 × 1280 |
| Galaxy Tab S Ultra | about 924 × 1480 |

## What each screen does

| Screen | Upright | Sideways |
|---|---|---|
| Menu | Along the bottom, icon beside word | A narrow column at the left edge, icon above word |
| Read | The meaning of the verse, where there is one, beside it. A quarter verse on each row there | From 68rem wide, two columns: the text, and beside it search, the contents and the word that was tapped |
| One verse | The verse on the left, its words and meanings on the right. The verse stays in view while the meanings scroll | The same |
| Full reading | Larger letters that fill the width, for a tablet on a stand. No menu | The same |
| Listen | Previous, Play and Next stay at the bottom edge. Meanings are shown until turned off | The same, with the meanings to the right |
| Practise | Verses of a level in two columns, and large Easy, Shaky and Missed buttons | In a lesson, the buttons are to the right of the verse |
| A tapped word | Opens from the bottom edge | On Read, beside the text. Elsewhere, in the middle |

Turning the tablet, or resizing its window, keeps the same verse on the screen.

## iPad

- **Split screen.** Half of the screen gives the phone layout. Two thirds may give either, by width. iPadOS windows that can be resized freely follow the same rule.
- **Keyboard and trackpad.** Tab moves through the page, and what is chosen is never behind the menu. WebKit's source has a separate state for a mouse being the *main* pointer. If iPadOS sets it when a trackpad is attached, the page changes to the computer layout, which also works. Not checked on a real one.
- **Pencil.** Works as a finger. Nothing in the app is drawn or written by hand.
- **Screen staying on.** The full reading asks for it. In an app on the Home Screen this needs [iPadOS 18.4 or later](https://bugs.webkit.org/show_bug.cgi?id=254545). Where it is refused, the reading page says so.
- **Sound with the screen locked.** Not checked. The app joins several verses into one track to prevent a fault in Safari: see [phones.md](phones.md).
- **Saved data.** See [devices.md](../devices.md) for when Safari deletes what a site saved. Adding the app to the Home Screen is the better choice for anyone who keeps progress there: WebKit takes it into account when a site asks to keep its data ([WebKit](https://webkit.org/?p=14403)).

## Samsung Galaxy Tab

- **Split screen.** Sideways, half of an 11-inch screen is about 640 px, which gives the phone layout. Half of an Ultra is about 740 px, right at the limit, and may give either.
- **Upright, split into top and bottom.** The window is wider than it is high, so the menu moves to the left edge.
- **Keyboard cover and mouse.** The tablet layout stays: outside its desktop mode, Chrome on Android calls touch the main pointer whenever there is a touch screen, whatever else is attached ([source](https://github.com/chromium/chromium/blob/main/ui/base/pointer/pointer_device_android.cc), read 2026-12-22). Samsung Internet is built on Chromium, so the same is likely but not checked.
- **DeX.** Not checked. The layout may be either, depending on whether the browser counts DeX as desktop mode.
- **S Pen.** Works as a finger.
- **Screen staying on, and sound with the screen locked.** Built the same way as on Android phones. Not checked on a tablet.

## What was checked, and how

`tests/browser/tablet.spec.ts` plays the part of a touch screen in four upright and four sideways sizes, and three split-screen widths. It checks the menu's place, meanings beside the verse, that no page is wider than the window with small and with the largest letters, that Play covers nothing, that turning keeps the verse, and moving by keyboard.

| Browser engine | State |
|---|---|
| Chromium (Chrome, Samsung Internet) | Passes, 2026-12-22 |
| WebKit (Safari on iPad) | Runs with every pull request, as part of the iPhone project. It cannot be run on the machine this was written on |

## What needs a real tablet

1. Open the full reading, scroll to a verse, turn the tablet. The same verse should be on the screen.
2. Attach a keyboard with a trackpad. Note whether the menu moves to the top.
3. Split the screen with another app, and drag the divider.
4. Start Listen, wait for the chanting, and lock the screen. Let it go on for more than five minutes.
5. Leave the full reading open for longer than the screen's usual timeout.
6. Hold the tablet in both hands. Can both thumbs reach the menu and Play?
7. On a Galaxy Tab, try it in DeX.
