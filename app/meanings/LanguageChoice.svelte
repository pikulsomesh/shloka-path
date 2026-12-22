<script lang="ts">
  import { t } from '../lib/labels'
  import { hasLabels } from '../lib/language.svelte'
  import { chooseLanguage, settings } from '../lib/settings.svelte'
  import { languages, type Language } from './languages'
  import { loadFailed } from './translations.svelte'

  const id = $props.id()
  const all = Object.entries(languages) as [Language, (typeof languages)[Language]][]
  const name = $derived(t(languages[settings.meanings].name))
  /** Menus and buttons can be in this language too. */
  const both = $derived(settings.meanings !== 'en' && hasLabels(settings.meanings))
</script>

<div>
  <label for={id}>Language</label>
  <select {id} bind:value={() => settings.meanings, chooseLanguage} aria-describedby={settings.meanings === 'en' ? undefined : `${id}-note`}>
    {#each all as [code, { name, own }] (code)}
      <option value={code}>{own && own !== t(name) ? `${own} · ${t(name)}` : t(name)}</option>
    {/each}
  </select>
  {#if both}
    <label class="tick">
      <input type="checkbox" bind:checked={() => settings.menus === 'on', (on) => (settings.menus = on ? 'on' : 'off')} />
      Menus and buttons too
    </label>
  {/if}
  {#if settings.meanings !== 'en'}
    <p id="{id}-note">
      {#if both}
        Unreviewed. Claude translated the meanings, menus and buttons from the English, and no {name} reader has checked them yet. Anything not translated stays in English.
      {:else}
        Unreviewed. Claude translated the meanings from the English, and no {name} reader has checked them yet. Menus and buttons stay in English for now.
      {/if}
    </p>
  {/if}
  <p role="status">{#if loadFailed()}This language could not be downloaded, so the meanings are in English. It is tried again when you are online.{/if}</p>
</div>

<style>
  label { display: block; margin-bottom: 0.4rem; }
  .tick { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; margin: 0.25rem 0 0; }
  .tick input { width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  select {
    min-height: 2.75rem;
    max-width: 100%;
    padding: 0 0.9rem;
    color: var(--ink);
    background: var(--raised);
    border: 1px solid var(--muted);
    border-radius: 0.6rem;
  }
  p { color: var(--muted); }
  p:empty { margin: 0; }
</style>
