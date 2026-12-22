<script lang="ts">
  import { writeTime } from '../lib/dates'
  import '../progress/buttons.css'
  import { syncing } from './sync.svelte'

  /** Deleting is offered only in Settings, where there is room to explain it. */
  let { canDelete = false }: { canDelete?: boolean } = $props()

  let asking = $state(false)

  const time = (at: Date | number) => writeTime(at, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }, [])
</script>

{#if syncing.state === 'on'}
  <p>
    Signed in as {syncing.email}.
    {#if syncing.syncedAt}<span data-testid="synced">Last synced {time(syncing.syncedAt)}.</span>{/if}
  </p>
  {#if asking}
    <div class="confirm" role="group" aria-label="Delete my account">
      <p>
        This deletes your account and the synced copy of your progress. It can’t be undone. What is saved on this device
        stays here. Google will ask you to sign in again first.
      </p>
      <div class="actions">
        <button type="button" class="progress-button" onclick={() => (asking = false)} disabled={syncing.busy}>Keep my account</button>
        <button
          type="button" class="progress-button delete" disabled={syncing.busy}
          onclick={async () => { await syncing.deleteAccount(); asking = false }}
        >Delete my account now</button>
      </div>
    </div>
  {:else}
    <div class="actions">
      <button type="button" class="progress-button" onclick={syncing.syncNow} disabled={syncing.busy}>Sync now</button>
      <button type="button" class="progress-button" onclick={() => syncing.signOut()} disabled={syncing.busy}>Sign out</button>
      {#if canDelete}<button type="button" class="progress-button" onclick={() => (asking = true)} disabled={syncing.busy}>Delete my account</button>{/if}
    </div>
  {/if}
{:else if syncing.state === 'deleting'}
  <p>Your account {syncing.email} is not fully deleted yet. Nothing is being synced.</p>
  <div class="actions">
    <button type="button" class="progress-button delete" onclick={() => syncing.deleteAccount()} disabled={syncing.busy}>Finish deleting my account</button>
  </div>
{:else if syncing.state === 'other-account'}
  <div class="confirm" role="group" aria-label="Different account">
    <p>
      The progress on this device was last synced with a different account. Do you want to add it to
      {syncing.email}?
    </p>
    <div class="actions">
      <button type="button" class="progress-button" onclick={() => syncing.signOut()} disabled={syncing.busy}>No, sign out</button>
      <button type="button" class="progress-button" onclick={syncing.combine} disabled={syncing.busy}>Add it</button>
    </div>
  </div>
{:else}
  <p>
    Practise on your phone and carry on from your laptop. What syncs is kept in a record at Google that no other learner
    can open. Your notes, recordings, birth star and pasted verses stay on this device. The app works without signing in too.
  </p>
  <p>New here? The same button makes your account.</p>
  <div class="actions">
    <button type="button" class="progress-button main" onclick={() => syncing.connect()} disabled={syncing.busy || syncing.state === 'loading'}>
      {syncing.state === 'loading' ? 'One moment…' : 'Sign in with Google'}
    </button>
  </div>
{/if}

<p class="message" role="status">{syncing.message}</p>

<style>
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1rem 0; }
  .confirm { margin: 1rem 0; padding: 0.4rem 1rem; border-left: 3px solid var(--mark); background: var(--mark-wash); }
  .delete { border-color: var(--mark); font-weight: 600; }
  .message { color: var(--muted); min-height: 1.55em; }
</style>
