<script lang="ts">
  import { t } from './labels'
  import { scripts, toScript, type Script } from './scripts'
  import { chooseScript, settings } from './settings.svelte'

  /** With the name of the script beside its letter, where the screen is wide. */
  let { named = false }: { named?: boolean } = $props()
  const names = Object.entries(scripts) as [Script, (typeof scripts)[Script]][]
  const letter = (script: Script) => (script === 'roman' ? 'a' : toScript('a', script))
</script>

<!-- The list itself is the device's own. It lies unseen over the letter, so one tap opens it. -->
<span class="script">
  <span class="letter" aria-hidden="true">{letter(settings.script)}</span>
  {#if named}<span class="name" aria-hidden="true">{scripts[settings.script].own || t(scripts[settings.script].name)}</span>{/if}
  <span class="arrow" aria-hidden="true"></span>
  <select aria-label="Change script" title="Change script" bind:value={() => settings.script, chooseScript}>
    {#each names as [script, { name, own }] (script)}
      <option value={script}>{own ? `${own} · ${t(name)}` : t(name)}</option>
    {/each}
  </select>
</span>

<style>
  .script { position: relative; display: inline-flex; flex: none; align-items: center; justify-content: center; min-width: 2.75rem; height: 2.75rem; color: var(--accent); }
  .letter { font: 400 1.35rem/1 var(--script); }
  .name { margin-left: 0.4rem; white-space: nowrap; }
  .arrow { width: 0.3rem; height: 0.3rem; margin-left: 0.3rem; border: solid; border-width: 0 1.5px 1.5px 0; rotate: 45deg; translate: 0 -0.1rem; }
  /* Without the room that other boxes keep for their arrow, or it would lie over the button beside it. */
  select { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; opacity: 0; }
  .script:has(:focus-visible) { outline: 3px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
  @media (max-width: 59.99rem) {
    .name { display: none; }
  }
</style>
