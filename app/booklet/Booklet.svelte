<script lang="ts">
  import TextOptions from '../lib/TextOptions.svelte'
  import { fetchVerses } from '../lib/chapters'
  import { t } from '../lib/labels'
  import { flushSync, tick } from 'svelte'
  import type { Meanings } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import ScriptChoice from '../lib/ScriptChoice.svelte'
  import { loadWords } from '../lib/late-words'
  import { meaningsOf } from '../lib/meanings'
  import { scripts } from '../lib/scripts'
  import { settings } from '../lib/settings.svelte'
  import { texts } from '../lib/text'
  import LanguageChoice from '../meanings/LanguageChoice.svelte'
  import { menuLanguage } from '../lib/language.svelte'
  import { loadFailed, translationsOf } from '../meanings/translations.svelte'
  import { copyOfText } from '../download/from-text'
  import { fullSheet } from '../download/paper'
  import SaveFile, { type Order } from '../download/SaveFile.svelte'
  import Pages, { type Reading, type Extra } from './Pages.svelte'

  /** #/download/gita opens with that text chosen, and so does the older address #/print/gita. */
  let { rest }: { rest: string[] } = $props()

  let chosen = $derived(texts.find(({ id }) => id === rest[0])?.id ?? texts[0]!.id)
  const text = $derived(texts.find(({ id }) => id === chosen)!)
  let part = $derived(text && 'all')
  const sections = $derived(part === 'all' ? text.sections : text.sections.filter(({ id }) => id === part))

  let reading = $state<Reading>(settings.view === 'printed' ? 'printed' : 'easy')
  let letters = $state<'14' | '18' | '24'>('14')
  let extra = $state<Extra>('none')
  let paper = $state<'full' | 'small'>('full')

  // Most verses keep their meaning in a file of its own, which is fetched only when it is wanted.
  let tries = $state(0)
  const none: Promise<Meanings> = Promise.resolve({ verses: {} })
  const everyMeaning = async (id: string) => (await loadWords(), meaningsOf(id))
  const meanings = $derived((void tries, extra === 'none' ? none : everyMeaning(text.id)))

  const title = $derived(sections.length < text.sections.length ? `${text.title}: ${sections[0]!.title}` : text.title)

  const unreviewed = $derived(extra !== 'none' || sections.some(({ verses }) => verses.some(({ review }) => review.breaks === 'unreviewed')))

  // Margins with page numbers, where the browser can draw them. Paper cannot be corrected, so each page says what is unchecked.
  const pageStyle = $derived(`@page {
    ${paper === 'small' ? 'size: A5;' : ''}
    margin: ${paper === 'small' ? '14mm 12mm 16mm' : '18mm 18mm 20mm'};
    ${unreviewed ? '@bottom-left { content: "Unreviewed"; font: 8pt system-ui, sans-serif; color: #555; }' : ''}
    @bottom-right { content: counter(page); font: 9pt system-ui, sans-serif; color: #555; }
  }`)

  /** A long text is only drawn whole for the printer. On the screen that would hold up a phone for seconds. */
  const ON_SCREEN = 150
  let whole = $state(false)
  const ids = $derived(sections.flatMap(({ verses }) => verses.map(({ id }) => id)))
  // The browser's own Print command cannot wait for chapters that are still to be fetched.
  $effect(() => void fetchVerses(ids)?.catch(() => {}))

  /** The browser offers the page's title as the name of the PDF. */
  let before = ''
  function name() {
    flushSync(() => (whole = true))
    before ||= document.title
    document.title = `${title} (${t(scripts[settings.script].name)})`
  }
  function unname() {
    whole = false
    if (before) document.title = before
    before = ''
  }

  let working = $state(false)
  async function print() {
    working = true
    try {
      await meanings.catch(() => {})
      await fetchVerses(ids)
      whole = true
      await tick()
      await document.fonts.ready // Otherwise the first copy could come out in another typeface.
    } finally {
      working = false
    }
    window.print()
  }

  /** Gathers what goes into a file. A meaning that is still on its way is waited for, so that none is left out unnoticed. */
  async function order(): Promise<Order> {
    const more = await meanings
    if (extra !== 'none' && settings.meanings !== 'en')
      for (let i = 0; i < 100 && !translationsOf(settings.meanings) && !loadFailed(); i++) await new Promise((later) => setTimeout(later, 100))
    return { copy: copyOfText(text, sections, title, { reading, extra }, more), letters: Number(letters), paper: paper === 'small' ? 'a5' : fullSheet() }
  }
  const choices = $derived(JSON.stringify([text.id, part, reading, letters, extra, paper, settings.script, settings.second, settings.meanings, settings.longMarks, settings.marks, menuLanguage()]))

  const canPrint = 'print' in window
</script>

<svelte:head>{@html `<style>${pageStyle}</style>`}</svelte:head>
<svelte:window onbeforeprint={name} onafterprint={unname} />

<div class="choose">
  <h1>Download or print</h1>
  <p>The copy is made on your device. Paper cannot be corrected later, so every copy says what no person has checked yet.</p>

  <div class="choices">
    <label>
      Text
      <select bind:value={chosen}>
        <TextOptions />
      </select>
    </label>
    {#if text.sections.length > 1}
      <label>
        Part
        <select bind:value={part}>
          <option value="all">The whole text</option>
          {#each text.sections as section (section.id)}<option value={section.id}>{section.title}</option>{/each}
        </select>
      </label>
    {/if}
    <ScriptChoice />
    <Choice label="Lines" bind:value={reading} options={[{ value: 'easy', label: 'Easy to say' }, { value: 'printed', label: 'As printed' }]} />
    <Choice label="Letters on paper" bind:value={letters} options={[{ value: '14', label: 'Medium' }, { value: '18', label: 'Large' }, { value: '24', label: 'Huge' }]} />
    <Choice label="Meanings" bind:value={extra} options={[{ value: 'none', label: 'None' }, { value: 'verse', label: 'Each verse' }, { value: 'word', label: 'Each word' }]} />
    {#if extra !== 'none'}<LanguageChoice />{/if}
    <Choice label="Page" bind:value={paper} options={[{ value: 'full', label: 'Full sheet' }, { value: 'small', label: 'Small (A5)' }]} />
  </div>
  <SaveFile {order} {choices} />
  {#if paper === 'small'}
    <p class="quiet">For a folded booklet, download the small pages as a PDF, then print that file with your printer’s “Booklet” setting.</p>
  {/if}
  {#await meanings catch}
    <p role="alert">The meanings could not be loaded, so some would be missing. <button class="chip" type="button" onclick={() => tries++}>Try again</button></p>
  {/await}
  {#if canPrint}<p><button class="progress-button" type="button" disabled={working} onclick={print}>Print</button></p>{/if}
  <h2>What it will hold</h2>
  {#if ids.length > ON_SCREEN}<p class="quiet">Only the first {ON_SCREEN} verses are shown here. The copy has all {ids.length}.</p>{/if}
</div>

{#await meanings}
  <Pages {text} {sections} {title} {reading} {letters} {extra} limit={whole ? Infinity : ON_SCREEN} meanings={{ verses: {} }} />
{:then more}
  <Pages {text} {sections} {title} {reading} {letters} {extra} limit={whole ? Infinity : ON_SCREEN} meanings={more} />
{:catch}
  <Pages {text} {sections} {title} {reading} {letters} {extra} limit={whole ? Infinity : ON_SCREEN} meanings={{ verses: {} }} />
{/await}

<style>
  .choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); gap: 1.25rem 2rem; align-items: start; margin: 1.25rem 0; }
  label { display: grid; gap: 0.4rem; }
  select { width: 100%; min-height: 2.75rem; padding: 0 0.9rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); }
  .quiet { color: var(--muted); }
  @media print {
    .choose { display: none; }
  }
</style>
