<script lang="ts">
  import '../progress/buttons.css'
  import { onMount } from 'svelte'
  import { CACHE_PREFIX } from '../coach/model-files'

  /** Nothing is shown until the download is here. The page that listens is not loaded for this. */
  let names = $state.raw<string[]>([])
  let removed = $state(false)

  onMount(async () => {
    try {
      names = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX))
    } catch {
      // Storage is blocked, so nothing is kept.
    }
  })

  async function remove() {
    await Promise.all(names.map((name) => caches.delete(name)))
    removed = true
  }
</script>

{#if names.length > 0}
  <section aria-labelledby="kept-ear">
    <h2 id="kept-ear">Checking your chanting</h2>
    {#if removed}
      <p role="status">The download is removed. The app will ask before it downloads it again.</p>
    {:else}
      <p>What the app needs to listen to you is on this device, and takes up about 200 MB.</p>
      <button type="button" class="progress-button" onclick={remove}>Remove the download</button>
    {/if}
  </section>
{/if}
