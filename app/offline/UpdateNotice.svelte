<script lang="ts">
  import { onNewRelease } from '../lib/offline'

  // Never reloads by itself: someone may be in the middle of a recitation.
  let ready = $state(false)
  $effect(() => onNewRelease(() => (ready = true)))
</script>

<div role="status">
  {#if ready}
    <p>
      A new version is ready. Your progress is kept.
      <button type="button" onclick={() => location.reload()}>Reload</button>
    </p>
  {/if}
</div>

<style>
  p {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 1rem;
    max-width: 60rem;
    margin: 0 auto;
    padding: 0.25rem 1.25rem;
    background: var(--accent-wash);
  }
  button {
    min-height: 2.75rem;
    padding: 0 1rem;
    border: 1px solid var(--accent);
    border-radius: 0.4rem;
    background: none;
  }
</style>
