<script lang="ts">
  import '../progress/buttons.css'
  import { ear } from './ear.svelte'

  /** Opens the page that listens. It shows nothing on a device that cannot listen. */
  let { verse, main = false }: { verse: string; main?: boolean } = $props()
</script>

{#if ear.possible}
  <p>
    <a class={['progress-button', { main }]} href="#/practise/{verse}/check">Check my chanting</a>
    <span>The app listens and shows which syllables to look at.</span>
  </p>
{/if}

<style>
  p { margin: 1.25rem 0; }
  span { display: block; margin-top: 0.35rem; color: var(--muted); font-size: 0.95rem; }
</style>
