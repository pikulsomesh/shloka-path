<script lang="ts">
  import { sharedPlayer } from '../player/player.svelte'

  let { src, label, onmissing }: { src: string; label: string; onmissing: (missing: boolean) => void } = $props()
  let missing = $state(false)

  function report(value: boolean) {
    missing = value
    onmissing(value)
  }

  /** Only one recording plays at a time, so two voices never overlap. The player's sound is not in the page. */
  function pauseOthers(event: Event) {
    sharedPlayer().pause()
    for (const other of document.querySelectorAll('audio')) if (other !== event.currentTarget) other.pause()
  }
</script>

{#if missing}
  <p class="missing">This recording could not be loaded. Check the connection, or skip it for now.</p>
{/if}
<audio controls preload="metadata" aria-label={label} src={import.meta.env.BASE_URL + src} onplay={pauseOthers} onerror={() => report(true)} onloadedmetadata={() => report(false)}></audio>

<style>
  audio { display: block; width: 100%; max-width: 32rem; margin: 0.75rem 0; }
  .missing { color: var(--accent); }
</style>
