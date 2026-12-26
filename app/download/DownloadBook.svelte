<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import type { BookEntry } from '../books/list'
  import { loadIndex } from '../books/load'
  import type { BookIndex } from '../books/types'
  import { sayName } from '../books/words'
  import Choice from '../lib/Choice.svelte'
  import ScriptChoice from '../lib/ScriptChoice.svelte'
  import { settings } from '../lib/settings.svelte'
  import { verseChoice, verseChoices, type VerseChoice } from '../reader/views'
  import { chaptersIn, copyOfBook } from './from-book'
  import { fullSheet } from './paper'
  import SaveFile, { type Order } from './SaveFile.svelte'

  let { book, division = '', chapter = '' }: { book: BookEntry; division?: string; chapter?: string } = $props()

  let index = $state.raw<BookIndex>()
  let failed = $state(false)
  let part = $state(untrack(() => division))
  let one = $state(untrack(() => chapter))
  let letters = $state<'14' | '18' | '24'>('14')
  /** Only a book with word breaks has more than one way. */
  let chosen = $state<VerseChoice>(verseChoice(settings.view))
  const reading = $derived(index?.breaks ? chosen : 'printed')
  let paper = $state<'full' | 'small'>('full')

  async function open() {
    failed = false
    try {
      index = await loadIndex(book.id)
    } catch {
      failed = true
    }
  }
  onMount(() => void open())

  const chapters = $derived(index?.divisions.find(({ id }) => id === part)?.chapters ?? [])
  const wanted = $derived({ ...(part && { division: part }), ...(part && one && { chapter: one }) })
  const count = $derived(index ? chaptersIn(index, wanted).length : 0)

  const order = async (): Promise<Order> => ({ copy: copyOfBook(index!, wanted, reading), letters: Number(letters), paper: paper === 'small' ? 'a5' : fullSheet() })
  const choices = $derived(JSON.stringify([wanted, reading, letters, paper, settings.script, settings.longMarks, settings.marks]))
</script>

<p class="back"><a href="#/book/{book.id}">{sayName(book.title)}</a></p>
<h1>Download</h1>
<p>The file is made on your device.</p>

{#if failed}
  <p role="alert">The book could not be loaded. Check your connection. <button class="again" type="button" onclick={open}>Try again</button></p>
{:else if !index}
  <p role="status">Loading the list of chapters</p>
{:else}
  <div class="choices">
    <label>
      Part
      <select bind:value={() => part, (value) => { part = value; one = '' }}>
        <option value="">The whole book</option>
        {#each index.divisions as { id, title } (id)}<option value={id}>{sayName(title)}</option>{/each}
      </select>
    </label>
    {#if chapters.length > 1}
      <label>
        Chapter
        <select bind:value={one}>
          <option value="">All chapters</option>
          {#each chapters as { id, title } (id)}<option value={id}>{id}{title ? ` · ${sayName(title)}` : ''}</option>{/each}
        </select>
      </label>
    {/if}
    <ScriptChoice />
    {#if index.breaks}<Choice label="Lines" bind:value={chosen} options={verseChoices} />{/if}
    <Choice label="Letters on paper" bind:value={letters} options={[{ value: '14', label: 'Medium' }, { value: '18', label: 'Large' }, { value: '24', label: 'Huge' }]} />
    <Choice label="Page" bind:value={paper} options={[{ value: 'full', label: 'Full sheet' }, { value: 'small', label: 'Small (A5)' }]} />
  </div>
  {#if count > 60}<p class="quiet">This is a long book, so the file is large and can take a few minutes. Keep this page open. One part is quicker.</p>{/if}
  <SaveFile {order} {choices} />
{/if}

<style>
  .back { margin: 0; }
  .back a { line-height: 2.75rem; }
  h1 { margin-top: 0; }
  .choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); gap: 1.25rem 2rem; align-items: start; margin: 1.25rem 0; }
  label { display: grid; gap: 0.4rem; }
  select { width: 100%; }
  .quiet { color: var(--muted); }
  .again { min-height: 2.75rem; padding: 0; border: 0; background: none; color: var(--accent); text-decoration: underline; cursor: pointer; }
</style>
