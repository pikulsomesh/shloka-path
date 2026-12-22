<script lang="ts">
  import type { Word } from '../../content/types'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings, show } from '../lib/settings.svelte'
  import { namesOf, pageOfName, texts } from '../lib/text'
  import WordEntry from '../reader/WordEntry.svelte'

  /** ["58"] for the Viṣṇu Sahasranāma, and ["lsn", "58"] for another text. */
  let { rest }: { rest: string[] } = $props()

  const textId = $derived(rest.length > 1 ? rest[0]! : 'vsn')
  const text = $derived(texts.find(({ id }) => id === textId))
  const names = $derived(namesOf(textId))
  const name = $derived(names[Number(rest.at(-1)) - 1])
  const verse = $derived(name && text?.verses.find(({ id }) => id === `${textId}-names-${name.verse}`))
  const word = $derived<Word | undefined>(verse?.lines.flatMap((line) => line.words).find((item) => item.name === name?.n))
</script>

{#if name && verse && word}
  <header data-script={settings.script}>
    <h1 lang="sa">{show(word.form)}</h1>
    <ScriptButton />
  </header>
  {#if textId !== 'vsn'}<p class="place">{text?.title}</p>{/if}
  <p class="place">Name {name.n} of {names.length}, in <a href="#/read/{verse.id}/{name.n}">verse {name.verse}</a></p>
  {#key name.n}<WordEntry {word} page />{/key}
  <nav aria-label="Other names">
    {#if name.n > 1}<a href={pageOfName(names[name.n - 2]!)}>Previous name</a>{/if}
    {#if name.n < names.length}<a class="next" href={pageOfName(names[name.n]!)}>Next name</a>{/if}
  </nav>
{:else}
  <h1>Name not found</h1>
  <p>The names are numbered from 1 to {names.length || 1000}. <a href="#/read/text/{text?.id ?? 'vsn'}">Go to the text</a></p>
{/if}

<style>
  header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  h1 { margin: 0; min-width: 0; overflow-wrap: anywhere; font-family: var(--script); }
  .place { margin: 0.25rem 0 0; }
  .place:has(+ :not(.place)) { margin-bottom: 1rem; }
  .place { color: var(--muted); }
  nav { display: flex; margin-top: 1.5rem; border-top: 1px solid var(--line); }
  nav a { line-height: 2.75rem; padding: 0.35rem 0; }
  .next { margin-left: auto; }
</style>
