<script lang="ts">
  import { install } from './install.svelte'

  const isMac = ['mac', 'ipad'].includes(install.device.system)

  const shortcuts = [
    { keys: ['→', '←'], names: 'Right and left arrow', does: 'The next or previous verse in Read, on the page for one verse, in the full reading and in Listen.' },
    { keys: ['Space'], names: 'Space', does: 'Play or pause, in Listen.' },
    { keys: [isMac ? '⌘ K' : 'Ctrl K'], names: isMac ? 'Command and K' : 'Control and K', does: 'Search for a verse, a name or a meaning.' },
    { keys: ['Enter'], names: 'Enter', does: 'Open the word you have reached with Tab.' },
    { keys: ['Esc'], names: 'Escape', does: 'Close a word or the display choices.' },
  ]
</script>

<dl>
  {#each shortcuts as { keys, names, does } (names)}
    <div>
      <dt>{#each keys as key (key)}<kbd aria-hidden="true">{key}</kbd> {/each}<span class="hidden">{names}</span></dt>
      <dd>{does}</dd>
    </div>
  {/each}
</dl>
<p>The play, pause and skip keys on a keyboard or headphones work on every page, and usually while you use another program.</p>
<p>To print a text, open it in Read or the full reading and press {isMac ? '⌘ P' : 'Ctrl P'}.</p>

<style>
  dl { max-width: 40rem; margin: 0.5rem 0; }
  div { display: grid; grid-template-columns: 6rem 1fr; gap: 1rem; padding: 0.5rem 0; }
  dd { margin: 0; }
  kbd { padding: 0.15rem 0.5rem; border: 1px solid var(--line); border-radius: 0.4rem; background: var(--raised); font: 0.9rem var(--ui); white-space: nowrap; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
