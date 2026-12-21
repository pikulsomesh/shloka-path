/** Public by design: it names the project. Access is decided by firestore.rules. */
export const firebaseConfig = {
  apiKey: 'AIzaSyAx7ZSu5cGHaPoz22yS9FuBnBsTM83YOCM',
  authDomain: 'shloka-path.firebaseapp.com',
  projectId: 'shloka-path',
  appId: '1:515619775081:web:c3cd64bd8011d2299338f8',
}

/** Set only by `npm run build:sync-test`. The published app never contains the test sign-in. */
export const useEmulator = import.meta.env.VITE_SYNC_EMULATOR === 'yes'

/** firestore.rules was published in the Firebase console on 2026-12-21. */
const published = true

export const syncEnabled = published || useEmulator
