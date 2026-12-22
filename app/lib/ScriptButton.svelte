<script lang="ts">
  import { scripts, toScript, type Script } from './scripts'
  import { settings } from './settings.svelte'

  const names = Object.entries(scripts) as [Script, (typeof scripts)[Script]][]
  const letter = (script: Script) => (script === 'roman' ? 'a' : toScript('a', script))
</script>

<!-- The list itself is the device's own. It lies unseen over the letter, so one tap opens it. -->
<span class="script">
  <span class="letter" aria-hidden="true">{letter(settings.script)}</span>
  <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
  <select aria-label="Change script" title="Change script" bind:value={settings.script}>
    {#each names as [script, { name, own }] (script)}
      <option value={script}>{own ? `${name} · ${own}` : name}</option>
    {/each}
  </select>
</span>

<style>
  .script { position: relative; display: inline-flex; flex: none; align-items: center; justify-content: center; min-width: 2.75rem; height: 2.75rem; color: var(--accent); }
  .letter { font: 400 1.35rem/1 var(--script); }
  svg { width: 0.75rem; fill: none; stroke: currentColor; stroke-width: 1.5; }
  select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .script:has(:focus-visible) { outline: 3px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
</style>
