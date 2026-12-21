<script lang="ts">
  import { onMount, tick } from 'svelte'
  import type { Verse, Word } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import { settings } from '../lib/settings.svelte'
  import { findVerse, texts, verseTitle } from '../lib/text'
  import MarksKey from '../reader/MarksKey.svelte'
  import { currentPlace, lastPlace, placeInHistory, returnTo, savePlace } from '../reader/place'
  import VerseView from '../reader/VerseView.svelte'
  import WordDetails from '../reader/WordDetails.svelte'

  /** Nothing, a verse id, or a verse id and a name number. */
  let { rest }: { rest: string[] } = $props()

  const target = $derived(findVerse(rest[0] ?? ''))
  const text = $derived(target?.text ?? texts[0]!)

  let picked = $state.raw<{ verse: Verse; line: number; words: Word[] } | null>(null)

  const views = [
    { value: 'printed' as const, label: 'As printed' },
    { value: 'easy' as const, label: 'Easy to say' },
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
    tick().then(() => document.getElementById(verse.id)?.scrollIntoView())
    const line = verse.lines.findIndex(({ words }) => words.some((word) => word.name === name))
    if (line >= 0) picked = { verse, line, words: verse.lines[line]!.words.filter((word) => word.name === name) }
  })
</script>

<svelte:window onscroll={noteScroll} />

<h1>{text.title}</h1>
<p>Tap a word for its parts and meaning.</p>
<p class="review">The word breaks marked “Unreviewed” have not been checked by a person yet.</p>
{#if settings.view === 'easy'}<MarksKey />{/if}

{#if texts.length > 1}
  <nav aria-label="Texts">
    {#each texts as other (other.id)}
      <a href="#/read/{other.verses[0]?.id}" aria-current={other === text ? 'true' : undefined}>{other.title}</a>
    {/each}
  </nav>
{/if}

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
  nav { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
  nav a { line-height: 2.75rem; }
  nav a[aria-current] { color: var(--ink); text-decoration: none; font-weight: 600; }
  .views { position: sticky; top: 0; z-index: 1; margin: 1rem 0 0; padding: 0.5rem 0; background: var(--paper); }
</style>
