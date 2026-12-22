<script lang="ts">
  import { languages, type Language } from '../meanings/languages'
  import { t } from './labels'
  import { chooseLanguage, settings } from './settings.svelte'

  /** With the name of the language beside the globe, where the screen is wide. */
  let { named = false }: { named?: boolean } = $props()
  const all = Object.entries(languages) as [Language, (typeof languages)[Language]][]
  const now = $derived(languages[settings.meanings])
</script>

<!-- Made like ScriptButton. -->
<span class="language">
  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c-6 5.5-6 12.5 0 18M12 3c6 5.5 6 12.5 0 18" /></svg>
  {#if named}<span class="name" aria-hidden="true">{now.own || now.name}</span>{/if}
  <span class="arrow" aria-hidden="true"></span>
  <select aria-label="Change language" title="Change language" bind:value={() => settings.meanings, chooseLanguage}>
    {#each all as [code, { name, own }] (code)}
      <option value={code}>{own && own !== t(name) ? `${own} · ${t(name)}` : t(name)}</option>
    {/each}
  </select>
</span>

<style>
  .language { position: relative; display: inline-flex; flex: none; align-items: center; justify-content: center; min-width: 2.75rem; height: 2.75rem; color: var(--accent); }
  svg { width: 1.35rem; height: 1.35rem; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
  .name { margin-left: 0.4rem; white-space: nowrap; }
  .arrow { width: 0.3rem; height: 0.3rem; margin-left: 0.3rem; border: solid; border-width: 0 1.5px 1.5px 0; rotate: 45deg; translate: 0 -0.1rem; }
  /* Without the room that other boxes keep for their arrow, or it would lie over the button beside it. */
  select { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; opacity: 0; }
  .language:has(:focus-visible) { outline: 3px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
  @media (max-width: 59.99rem) {
    .name { display: none; }
  }
</style>
