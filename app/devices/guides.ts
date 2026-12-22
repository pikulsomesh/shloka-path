import type { Browser, Kind } from '../lib/device'

/** The readable half of docs/devices. Change both together. */
export interface DeviceGuide {
  /** "Android phone", as in the list in Settings. */
  name: string
  /** The heading of its page: "On an Android phone". */
  title: string
  link: string
  parts: { title: string; points: string[] }[]
}

const touch = 'Tap a word to see what it means and how it is divided. Tap a verse number to open that verse in large letters.'
// Whole sentences, because each is translated as one.
const keysWithCtrl = 'The right and left arrow keys go to the next and previous verse, and Space plays or pauses in Listen. Ctrl and K opens search.'
const keysWithCommand = 'The right and left arrow keys go to the next and previous verse, and Space plays or pauses in Listen. Command and K opens search.'
const addedKeys = 'With a keyboard: the right and left arrow keys go to the next and previous verse, and Space plays or pauses in Listen.'
const addedKeysWithCommand = 'With a keyboard: the right and left arrow keys go to the next and previous verse, and Space plays or pauses in Listen. Command and K opens search.'
const window = 'The layout follows the width of the window. A narrow window beside another program gets the layout of a phone.'
const tablet = [
  'Held upright, the menu is at the bottom. Held sideways, it is at the left edge. Turning the tablet keeps your verse.',
  'Tap a verse number to open that verse in large letters, with every word and its meaning beside it.',
  'Tap a word to see what it means and how it is divided.',
  'The full reading fills the width with larger letters, for a tablet on a stand.',
]
const tabletSound = 'In Listen, the Play button stays at the bottom edge, and the meanings are beside or below the verse.'
const mediaKeys = 'The play, pause and skip keys on the keyboard or on headphones control the chanting. Another program that plays sound may take them.'
const oneBrowser = 'Each browser keeps its own progress. The installed app shares it with the browser that installed it.'
const appleSaving = [
  'The installed app and Safari keep separate progress. Install first, then practise in the app.',
  'Safari may delete what a website has saved after seven days of use without a visit. Install the app or turn on sync.',
]
const appleSound = [
  'In the installed app, the chanting may stop while the screen is off. The app is built to prevent this, but nobody has tried it on a real iPhone or iPad yet. If it stops, keep the screen on, or open this site in Safari to listen, where it should go on.',
  'Before you turn the screen off, wait until you hear the chanting.',
  'The full reading keeps the screen on. In the installed app this needs version 18.4 or later.',
]

export const guides: Record<Kind, DeviceGuide> = {
  'android-phone': {
    name: 'Android phone',
    title: 'On an Android phone',
    link: 'Using the app on an Android phone',
    parts: [
      { title: 'Reading', points: ['The menu is at the bottom, within reach of your thumb.', 'Each quarter of a verse has its own row. Turn the phone sideways for longer rows.', touch] },
      { title: 'Listening', points: ['Listen is made to go on with the screen off, with play and skip on the lock screen.', 'The full reading keeps the screen on.'] },
      { title: 'Keeping your progress', points: [oneBrowser, 'If you use both Chrome and Samsung Internet, choose one of them for practice, or turn on sync.'] },
    ],
  },
  'android-tablet': {
    name: 'Android tablet, such as Galaxy Tab',
    title: 'On an Android tablet',
    link: 'Using the app on an Android tablet',
    parts: [
      { title: 'Reading', points: [...tablet, 'Beside another app, a narrow window gets the layout of a phone.', addedKeys] },
      { title: 'Listening', points: [tabletSound, 'Listen is made to go on with the screen off, with play and skip on the lock screen.', 'The full reading keeps the screen on.'] },
      { title: 'Keeping your progress', points: [oneBrowser, 'If you use both Chrome and Samsung Internet, choose one of them for practice, or turn on sync.'] },
      { title: 'If the app takes your tablet for a computer', points: ['Large tablets often ask for the desktop version of a website, and then look like a Linux computer. Choose Android tablet in Settings, under “This device”.'] },
    ],
  },
  iphone: {
    name: 'iPhone',
    title: 'On an iPhone',
    link: 'Using the app on an iPhone',
    parts: [
      { title: 'Keeping your progress', points: appleSaving },
      { title: 'Reading', points: ['The menu is at the bottom, within reach of your thumb.', 'Each quarter of a verse has its own row. Turn the phone sideways for longer rows.', touch] },
      { title: 'Listening', points: appleSound },
    ],
  },
  ipad: {
    name: 'iPad',
    title: 'On an iPad',
    link: 'Using the app on an iPad',
    parts: [
      { title: 'Keeping your progress', points: appleSaving },
      { title: 'Reading', points: [...tablet, 'In a split screen, a narrow window gets the layout of a phone.', addedKeysWithCommand] },
      { title: 'Listening', points: [tabletSound, ...appleSound] },
    ],
  },
  windows: {
    name: 'Windows computer',
    title: 'On a Windows computer',
    link: 'Using the app on a Windows computer',
    parts: [
      { title: 'Reading', points: [window, 'In a wide window, Read has search and the contents at the right, and a clicked word opens there.', keysWithCtrl, 'If the letters are too small, choose a larger verse size, or press Ctrl and + to enlarge everything.'] },
      { title: 'Listening', points: [mediaKeys] },
      { title: 'Keeping your progress', points: [oneBrowser, 'Chrome and Edge do not share progress. Choose one of them, or turn on sync.'] },
    ],
  },
  mac: {
    name: 'Mac',
    title: 'On a Mac',
    link: 'Using the app on a Mac',
    parts: [
      { title: 'Reading', points: [window, 'In a wide window, Read has search and the contents at the right, and a clicked word opens there.', keysWithCommand] },
      { title: 'Listening', points: [mediaKeys] },
      { title: 'Keeping your progress', points: ['In Chrome or Edge, the installed app shares its progress with the browser.', 'In Safari, the app in the Dock keeps its own progress, apart from Safari.', 'Safari may delete what a website has saved after seven days of use without a visit. Turn on sync, or use Chrome.'] },
    ],
  },
  linux: {
    name: 'Linux computer',
    title: 'On a Linux computer',
    link: 'Using the app on a Linux computer',
    parts: [
      { title: 'Reading', points: [window, 'In a wide window, Read has search and the contents at the right, and a clicked word opens there.', keysWithCtrl] },
      { title: 'Listening', points: [mediaKeys] },
      { title: 'Keeping your progress', points: [oneBrowser, 'Firefox on Linux cannot install the app. It still works there as a page, also without a connection.'] },
    ],
  },
  chromeos: {
    name: 'Chromebook',
    title: 'On a Chromebook',
    link: 'Using the app on a Chromebook',
    parts: [
      { title: 'Reading', points: [window, 'In a wide window, Read has search and the contents at the right, and a clicked word opens there.', keysWithCtrl, touch] },
      { title: 'Listening', points: [mediaKeys] },
      { title: 'Keeping your progress', points: [oneBrowser] },
    ],
  },
}

/**
 * Whether Safari may delete saved progress here. WebKit exempts apps on the Home Screen (webkit.org/tracking-prevention).
 * It does not say whether that holds for the Dock on a Mac, so nobody is told there that installing helps.
 */
export const mayForget = (kind: Kind | 'unknown', browser: Browser, installed: boolean): boolean =>
  !installed && browser === 'safari' && (kind === 'iphone' || kind === 'ipad' || kind === 'mac')
