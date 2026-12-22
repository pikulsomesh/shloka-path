<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import { languages, type Language } from './languages'
  import { loadFailed } from './translations.svelte'

  const id = $props.id()
  const all = Object.entries(languages) as [Language, (typeof languages)[Language]][]
</script>

<div>
  <label for={id}>Meanings in</label>
  <select {id} bind:value={settings.meanings} aria-describedby={settings.meanings === 'en' ? undefined : `${id}-note`}>
    {#each all as [code, { name, own }] (code)}
      <option value={code}>{own ? `${name} · ${own}` : name}</option>
    {/each}
  </select>
  {#if settings.meanings !== 'en'}
    <p id="{id}-note">
      Unreviewed. Claude translated these from the English, and no {languages[settings.meanings].name} reader has checked them yet. Anything not translated stays in English.
    </p>
  {/if}
  <p role="status">{#if loadFailed()}This language could not be downloaded, so the meanings are in English. It is tried again when you are online.{/if}</p>
</div>

<style>
  label { display: block; margin-bottom: 0.4rem; }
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
