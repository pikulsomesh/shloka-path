<script lang="ts">
  import { install } from './install.svelte'

  const isMac = ['mac', 'ipad'].includes(install.device.system)

  const shortcuts = [
    { keys: ['→', '←'], label: 'Right and left arrow', about: 'The next or previous verse in Read, on the page for one verse, in the full reading and in Listen.' },
    { keys: ['Space'], label: 'Space', about: 'Play or pause, in Listen.' },
    { keys: [isMac ? '⌘ K' : 'Ctrl K'], label: isMac ? 'Command and K' : 'Control and K', about: 'Search for a verse, a name or a meaning.' },
    { keys: ['Enter'], label: 'Enter', about: 'Open the word you have reached with Tab.' },
    { keys: ['Esc'], label: 'Escape', about: 'Close a word or the display choices.' },
  ]
</script>

<dl>
  {#each shortcuts as { keys, label, about } (label)}
    <div>
      <dt>{#each keys as key (key)}<kbd aria-hidden="true">{key}</kbd> {/each}<span class="hidden">{label}</span></dt>
      <dd>{about}</dd>
    </div>
  {/each}
</dl>
<p>The play, pause and skip keys on a keyboard or headphones work on every page, and usually while you use another program.</p>
<p>To print or download a text, <a class="within" href="#/download">choose what goes in it</a>.</p>

<style>
  dl { max-width: 40rem; margin: 0.5rem 0; }
  div { display: grid; grid-template-columns: 6rem 1fr; gap: 1rem; padding: 0.5rem 0; }
  dd { margin: 0; }
  kbd { padding: 0.15rem 0.5rem; border: 1px solid var(--line); border-radius: 0.4rem; background: var(--raised); font: 0.9rem var(--ui); white-space: nowrap; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
