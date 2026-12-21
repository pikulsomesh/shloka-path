<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import { display } from '../lib/translit'
  import { buildIndex, search, type Hit, type SearchableVerse } from './search'

  let { verses }: { verses: SearchableVerse[] } = $props()

  let query = $state('')
  const index = $derived(buildIndex(verses))
  const found = $derived(search(index, query))
  const typed = $derived(query.trim() !== '')

  const message = $derived.by(() => {
    if (!typed) return ''
    if (found.total === 0) return 'Nothing found. Try fewer letters, an English word from the meaning, or a number.'
    if (found.total > found.hits.length) return `${found.total} found. Showing the closest ${found.hits.length}.`
    return `${found.total} found`
  })

  const verseLabel = (hit: Hit) => (hit.number === undefined ? hit.place : `${hit.place} ${hit.number}`)
  const address = (hit: Hit) => `#/read/${hit.verse}${hit.kind === 'name' ? `/${hit.name}` : ''}`
</script>

<div role="search">
  <label for="find">Find a verse or name</label>
  <input
    id="find"
    type="search"
    bind:value={query}
    autocomplete="off"
    autocapitalize="none"
    spellcheck="false"
    enterkeyhint="search"
    aria-describedby="find-help"
  />
  <p id="find-help">Type a number, a word in Roman or Devanagari, or part of a meaning. Accents are not needed: vishnu finds viṣṇu.</p>
  <p class="count" role="status">{message}</p>
</div>

{#if found.hits.length > 0}
  <ul>
    {#each found.hits as hit (hit.kind === 'name' ? `n${hit.name}` : hit.verse + hit.line)}
      <li>
        <a href={address(hit)}>
          <span class={['sanskrit', settings.script === 'devanagari' && 'deva']} lang={settings.script === 'devanagari' ? 'sa-Deva' : 'sa-Latn'}>
            {display(hit.kind === 'name' ? hit.form : hit.line, settings.script, settings.longEO)}
          </span>
          {#if hit.kind === 'name' && hit.meaning}<span class="meaning">{hit.meaning}</span>{/if}
          <span class="place">{hit.kind === 'name' ? `Name ${hit.name}, ${verseLabel(hit).toLowerCase()}` : verseLabel(hit)}</span>
        </a>
      </li>
    {/each}
  </ul>
{/if}

<style>
  label { display: block; font: 700 1.35rem/1.2 var(--verse); margin-bottom: 0.6rem; }
  input {
    width: 100%;
    max-width: 40rem;
    min-height: 3rem;
    padding: 0.5rem 0.9rem;
    font: 1.25rem/1.5 var(--verse), var(--deva);
    color: var(--ink);
    background: var(--raised);
    border: 1px solid var(--muted);
    border-radius: 0.5rem;
  }
  #find-help, .count, .place { color: var(--muted); }
  .count { min-height: 1.55em; }
  ul { list-style: none; margin: 1rem 0; padding: 0; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  a { display: grid; gap: 0.1rem; padding: 0.8rem 0; color: var(--ink); text-decoration: none; }
  a:hover .sanskrit { color: var(--mark); }
  .sanskrit { font: 1.35rem/1.5 var(--verse); overflow-wrap: anywhere; }
  .deva { font-family: var(--deva); }
  .place { font-size: 0.9rem; }
</style>
