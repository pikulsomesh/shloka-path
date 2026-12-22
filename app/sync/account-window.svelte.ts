import { syncing } from './sync.svelte'

/** The panel for signing in, which any page can open. */
class AccountPanel {
  open = $state(false)

  /** Call it straight from a tap, because Google's window opens only then. */
  show(): void {
    this.open = true
    if (!syncing.signedIn && (syncing.state === 'off' || syncing.state === 'ready')) void syncing.connect()
  }
}

export const account = new AccountPanel()
