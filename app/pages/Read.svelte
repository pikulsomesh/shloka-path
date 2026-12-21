<script lang="ts">
  import { onMount, tick } from 'svelte'
  import type { Verse, Word } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import { holdInView } from '../lib/scroll'
  import { settings } from '../lib/settings.svelte'
  import { findVerse, texts, verseTitle } from '../lib/text'
  import { currentPlace, lastPlace, placeInHistory, returnTo, savePlace } from '../reader/place'
  import Contents from '../reader/Contents.svelte'
  import Search from '../reader/Search.svelte'
  import MarksKey from '../reader/MarksKey.svelte'
  import VerseView from '../reader/VerseView.svelte'
  import WordDetails from '../reader/WordDetails.svelte'

  /** Nothing, a verse id, or a verse id and a name number. */
  let { rest }: { rest: string[] } = $props()

  const target = $derived(findVerse(rest[0] ?? ''))
  const text = $derived(target?.text ?? texts[0]!)

  let picked = $state.raw<{ verse: Verse; line: number; words: Word[] } | null>(null)

  const views = [
    { value: 'easy' as const, label: 'Easy to say' },
    { value: 'printed' as const, label: 'As printed' },
    { value: 'meaning' as const, label: 'By meaning' },
  ]

  let bar = $state(0)
  let waiting: ReturnType<typeof setTimeout> | undefined

  function noteScroll() {
    clearTimeout(waiting)
    waiting = setTimeout(() => savePlace(currentPlace(bar)), 150)
  }

  async function changeView(view: typeof settings.view) {
    const place = currentPlace(bar)
    settings.view = view
    await tick()
    returnTo(place)
  }

  onMount(() => {
    // An address with a verse opens there, unless the learner had already moved on from it.
    const place = placeInHistory() ?? (target ? null : lastPlace())
    if (place) tick().then(() => returnTo(place))
    return () => clearTimeout(waiting)
  })

  $effect(() => {
    if (!target || placeInHistory()) return
    const { verse } = target
    const name = Number(rest[1])
    tick().then(() => {
      const article = document.getElementById(verse.id)
      if (article) void holdInView(article)
    })
    const line = verse.lines.findIndex(({ words }) => words.some((word) => word.name === name))
    if (line >= 0) picked = { verse, line, words: verse.lines[line]!.words.filter((word) => word.name === name) }
  })
</script>

<svelte:window onscroll={noteScroll} />

<h1>{text.title}</h1>
<p class="review">Tap a word for its parts and meaning. Word breaks marked “Unreviewed” have not been checked by a person yet.</p>
{#if text.id === 'vsn'}<p><a href="#/ekadashi/read">Start the full reading</a></p>{/if}

<Search />
<Contents {text} />
{#if settings.view === 'easy'}<MarksKey />{/if}

<div class="views" bind:offsetHeight={bar}>
  <Choice label="View" hideLabel options={views} bind:value={() => settings.view, changeView} />
</div>

<div style:--bar="{bar}px">

{#each text.sections as section (section.id)}
  {#if text.sections.length > 1}<h2>{section.title}</h2>{/if}
  {#each section.verses as verse (verse.id)}
    <VerseView {verse} title={verseTitle(verse, section)} onpick={(line, words) => (picked = { verse, line, words })} />
  {/each}
{/each}
</div>

{#if picked}
  {#key picked}<WordDetails {...picked} onclose={() => (picked = null)} />{/key}
{/if}

<style>
  .review { color: var(--muted); }
  h2 { margin-bottom: 0.75rem; }
  .views { position: sticky; top: 0; z-index: 1; margin: 1rem 0 0; padding: 0.5rem 0; background: var(--paper); }
</style>
