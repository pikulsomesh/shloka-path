<script lang="ts">
  import Account from './Account.svelte'
  import { account } from './account-window.svelte'
  import { syncing } from './sync.svelte'

  /** Signed in, but the last sync did not work. The panel says why. */
  const failed = $derived(syncing.signedIn && syncing.message !== '')

  function open(dialog: HTMLDialogElement) {
    dialog.showModal()
    dialog.focus()
  }
</script>

<button type="button" class={['account', { in: syncing.signedIn }]} aria-haspopup="dialog" onclick={() => account.show()}>
  {#if syncing.signedIn}
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="3.75" /><path d="M3 20a7 7 0 0 1 9.5-6.5" /><path class="tick" d={failed ? 'M18 12.5v5M18 20.9v.1' : 'M14 18l2.5 2.5L21 15.5'} /></svg>
    <span>{failed ? 'Not synced' : 'Signed in'}</span>
  {:else}
    <span class="pill">Sign in</span>
  {/if}
</button>

{#if account.open}
  <dialog
    {@attach open}
    onclose={() => (account.open = false)}
    tabindex="-1"
    onclick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    aria-labelledby="account-title"
  >
    <div class="body">
      <h2 id="account-title">{syncing.signedIn ? 'Your account' : 'Sign in or sign up'}</h2>
      <Account />
      <p class="last">
        <a href="#/settings" onclick={(event) => event.currentTarget.closest('dialog')?.close()}>What syncs, and more</a>
        <button type="button" onclick={(event) => event.currentTarget.closest('dialog')?.close()}>Close</button>
      </p>
    </div>
  </dialog>
{/if}

<style>
  .account {
    order: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
    white-space: nowrap;
    cursor: pointer;
  }
  /* Smaller than the area to tap, so that the row stays calm. */
  .pill { padding: 0 0.9rem; border: 1px solid var(--accent); border-radius: 1.2rem; color: var(--accent); font-weight: 600; line-height: calc(2.25rem - 2px); }
  .tick { stroke: var(--accent); }
  svg { width: 1.25rem; height: 1.25rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  /* The header has room for the words only on a wide screen. Screen readers still say them. */
  @media (max-width: 63.99rem) {
    .in { width: 2.75rem; margin: 0 -0.75rem; }
    .in span { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  }
  dialog {
    width: 100%;
    max-width: 30rem;
    max-height: 90dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1rem 1rem 0 0;
    background: var(--raised);
    color: var(--ink);
    overflow: auto;
    outline: none;
    overscroll-behavior: contain;
  }
  dialog::backdrop { background: rgb(24 14 8 / 0.55); }
  @media (min-width: 48rem) {
    dialog { margin: auto; border-radius: 1rem; }
  }
  .body { padding: 1.25rem 1.25rem max(1rem, env(safe-area-inset-bottom)); }
  h2 { margin: 0; }
  .last { display: flex; flex-wrap: wrap; gap: 0 1.25rem; margin: 0; }
  .last a, .last button { padding: 0; border: 0; background: none; color: var(--accent); line-height: 2.75rem; text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
</style>
