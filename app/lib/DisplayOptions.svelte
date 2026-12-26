<script lang="ts">
  import type { Snippet } from 'svelte'
  import LanguageChoice from '../meanings/LanguageChoice.svelte'
  import Choice from './Choice.svelte'
  import ScriptChoice from './ScriptChoice.svelte'
  import { displayPanels } from './plugins'
  import { verseChoice, verseChoices } from '../reader/views'
  import { settings } from './settings.svelte'

  /** The choices about reading, in Settings and in the panel of every reading page. */
  interface Props {
    /** Off for a book in another language, where the choices about Sanskrit spelling change nothing. */
    sanskrit?: boolean
    /** Offers how verses are written, which most reading pages show above the verse. */
    view?: boolean
    /** Choices of a reading page alone, before the others. */
    page?: Snippet
    /** Opens "More choices", for a link to one of them. */
    more?: boolean
  }
  let { sanskrit = true, view = false, page, more = false }: Props = $props()
</script>

<div class="groups">
  {#if page}
    <section>
      <h2>This page</h2>
      {@render page()}
    </section>
  {/if}
  <section>
    <h2>{#if sanskrit}Language and letters{:else}Language{/if}</h2>
    <LanguageChoice />
    {#if sanskrit}<ScriptChoice />{/if}
  </section>
  <section>
    <h2>Look</h2>
    {#if view}<Choice label="Lines" bind:value={() => verseChoice(settings.view), (chosen) => (settings.view = chosen)} options={verseChoices} />{/if}
    <Choice
      label="Verse size"
      bind:value={settings.size}
      options={[
        { value: 'small', label: 'Small' },
        { value: 'medium', label: 'Medium' },
        { value: 'large', label: 'Large' },
        { value: 'huge', label: 'Huge' },
      ]}
    />
    <Choice
      label="Light or dark"
      bind:value={settings.theme}
      options={[
        { value: 'auto', label: 'Device' },
        { value: 'light', label: 'Light' },
        { value: 'dark', label: 'Dark' },
      ]}
    />
  </section>
</div>
{#if sanskrit}
  <details open={more}>
    <summary>More choices</summary>
    <div class="groups more">
      {#each displayPanels as { component: Panel }, i (i)}<Panel />{/each}
      {#if settings.script === 'roman'}
        <Choice
          label="Long e and o in Roman"
          bind:value={settings.longMarks}
          options={[{ value: 'plain', label: 'e and o' }, { value: 'marked', label: 'ē and ō' }]}
        />
      {/if}
      <Choice
        label="Reading marks (long vowels and joined sounds)"
        bind:value={settings.marks}
        options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]}
      />
    </div>
  </details>
{/if}

<style>
  /* Side by side where there is room, so that nobody has to scroll for the last one. */
  .groups { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr)); gap: 1.5rem 2rem; margin: 1rem 0; }
  section { display: grid; gap: 1.1rem; align-content: start; justify-items: start; min-width: 0; }
  h2 { margin: 0; font-size: 1.15rem; }
  .more { gap: 1.25rem 2rem; }
  details { border-top: 1px solid var(--line); }
  summary { min-height: 2.75rem; line-height: 2.75rem; color: var(--accent); font-weight: 600; cursor: pointer; }
</style>
