<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import type { Meanings, Verse, Word } from '../../content/types'
  import { keepScreenOn } from '../ekadashi/wake-lock'
  import { fetchVerses } from '../lib/chapters'
  import Choice from '../lib/Choice.svelte'
  import { t } from '../lib/labels'
  import { meaningsOf } from '../lib/meanings'
  import { settings } from '../lib/settings.svelte'
  import type { Section, Text } from '../lib/text'
  import { simpleMeanings } from '../meanings/simple'
  import { isLoaded } from '../meanings/translations.svelte'
  import Pages from './Pages.svelte'
  import PageVerse from './PageVerse.svelte'
  import WordDetails from './WordDetails.svelte'

  /** One of the app's texts, read in pages. Read and the full reading both use it. */
  interface Props {
    text: Text
    /** The id of the verse to open at. Without one, or with one from elsewhere, the text opens at its start. */
    at?: string | null
    /** A name to explain as soon as the page is open. */
    name?: number
    view: 'easy' | 'printed'
    onturn: (verse: Verse) => void
    close: string
    notice?: Snippet
    finish: Snippet
    after?: Snippet
  }
  let { text, at, name, view = $bindable(), onturn, close, notice, finish, after }: Props = $props()

  const start = $derived(Math.max(0, text.verses.findIndex(({ id }) => id === at)))
  const sections = $derived(new Map<string, Section>(text.sections.flatMap((section) => section.verses.map((verse) => [verse.id, section] as const))))
  let first = $state.raw<Verse>()

  let longer = $state.raw<Meanings>()
  let simple = $state.raw<Record<string, string>>()
  $effect(() => {
    let left = false
    // Without a connection the verses are still there, with the short meanings that came with them.
    meaningsOf(text.id).then((found) => left || (longer = found), () => left || (longer = undefined))
    return () => (left = true)
  })
  $effect(() => {
    if (settings.depth === 'simple') simpleMeanings().then((found) => (simple = found), () => {})
  })
  onMount(() => keepScreenOn(() => {}))

  /** The chapters on both sides of a page are fetched before it is turned. Their arrival can change what fits on it. */
  let arrived = $state(0)
  let failed = $state(false)
  function fetchAround(verse: Verse) {
    failed = false
    fetchVerses([verse.id])?.then(() => arrived++, () => (failed = true))
    const i = text.verses.indexOf(verse)
    fetchVerses(text.verses.slice(Math.max(0, i - 24), i + 48).map(({ id }) => id))?.then(() => arrived++, () => {})
  }

  let picked = $state.raw<{ verse: Verse; line: number; words: Word[] }>()
  $effect(() => {
    const verse = name ? text.verses[start] : undefined
    const line = verse?.lines.findIndex(({ words }) => words.some((word) => word.name === name)) ?? -1
    picked = verse && line >= 0 ? { verse, line, words: verse.lines[line]!.words.filter((word) => word.name === name) } : undefined
  })

  function place(from: Verse, to: Verse): string {
    const section = sections.get(from.id)!
    const same = sections.get(to.id) === section
    const verses = section.verses
    const number = (verse: Verse) => verse.number ?? verses.indexOf(verse) + 1
    const last = number(verses.at(-1)!)
    if (from.number === undefined) return verses.length > 1 ? t`${section.title}, ${number(from)} of ${last}` : section.title
    const said = from === to || !same || to.number === undefined ? t`Verse ${from.number} of ${last}` : t`Verses ${from.number} to ${to.number} of ${last}`
    // The names are the main part of their text, and need no title.
    // A chapter's number is enough: with its name, the verse would not fit a phone.
    const title = section.id.startsWith('chapter-') ? section.title.split(':')[0]! : section.title
    return section.id === 'names' || text.sections.length === 1 ? said : `${title} · ${said}`
  }
</script>

<Pages
  title={text.title}
  items={text.verses}
  {start}
  {place}
  onturn={(verse) => {
    first = verse
    fetchAround(verse)
    onturn(verse)
  }}
  {close}
  list="#/list/{first?.id ?? `text/${text.id}`}"
  {notice}
  {finish}
  {after}
  redraw={[longer, simple, view, isLoaded(), arrived]}
>
  {#snippet choices()}
    <div class="view"><Choice label="View" bind:value={view} options={[{ value: 'easy', label: 'Easy to say' }, { value: 'printed', label: 'As printed' }]} /></div>
  {/snippet}
  {#snippet item(verse, alone)}
    {#if failed && !verse.lines[0]!.printed}
      <p role="alert">This chapter could not be fetched. Check your connection. <button type="button" onclick={() => location.reload()}>Try again</button></p>
    {/if}
    <PageVerse {verse} section={sections.get(verse.id)!} text={text.id} {view} {alone} {longer} {simple} onpick={(line, words) => (picked = { verse, line, words })} />
  {/snippet}
</Pages>

{#if picked}
  {#key picked}<WordDetails {...picked} onclose={() => (picked = undefined)} />{/key}
{/if}

<style>
  .view { margin: 1.25rem 0; }
</style>
