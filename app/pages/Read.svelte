<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import type { Verse, Word } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import DisplayOptions from '../lib/DisplayOptions.svelte'
  import { stepVerse } from '../lib/keys'
  import { textPanels } from '../lib/plugins'
  import ScriptButton from '../lib/ScriptButton.svelte'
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

  /** Room for a second column. The same width is in the styles below. */
  const wide = new MediaQuery('(min-width: 68rem)')
  let side: HTMLElement

  function pick(verse: Verse, line: number, words: Word[]) {
    picked = { verse, line, words }
    side.scrollTop = 0
  }

  let bar = $state(0)
  let displayOpen = $state(false)
  let displayButton: HTMLButtonElement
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

  /** Keeps the same verse in place when a display choice changes the length of the lines. */
  let drawn = false
  $effect.pre(() => {
    void [settings.size, settings.script, settings.longMarks, settings.marks]
    if (!drawn) {
      drawn = true
      return
    }
    const place = currentPlace(bar)
    tick().then(() => requestAnimationFrame(() => returnTo(place)))
  })

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !displayOpen) return
    event.preventDefault()
    displayOpen = false
    displayButton.focus()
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
    if (line >= 0) pick(verse, line, verse.lines[line]!.words.filter((word) => word.name === name))
  })
</script>

<svelte:window
  onscroll={noteScroll}
  onkeydown={(event) => {
    closeOnEscape(event)
    stepVerse(event)
  }}
/>

<div class="columns">
<div>
<h1>{text.title}</h1>
<p class="review">Tap a word for its parts and meaning. Word breaks marked “Unreviewed” have not been checked by a person yet.</p>
{#if text.id === 'vsn'}<p class="start"><a href="#/ekadashi/read">Start the full reading</a></p>{/if}
{#each textPanels as { component: Panel }, i (i)}<Panel {text} />{/each}

</div>

<!-- Above the text on a narrow screen. Beside it on a wide one, where it stays in view. -->
<div class="side" bind:this={side}>
  <Search />
  {#if picked}
    {#key [picked, wide.current]}<WordDetails {...picked} beside={wide.current} onclose={() => (picked = null)} />{/key}
  {/if}
  {#if !picked || !wide.current}<Contents {text} beside={wide.current} />{/if}
</div>

<div class="text">
{#if settings.view === 'easy'}<MarksKey />{/if}

<div class="views" bind:offsetHeight={bar}>
  <div class="row">
    <Choice label="View" hideLabel options={views} bind:value={() => settings.view, changeView} />
    <span class="tools">
      <ScriptButton />
      <button bind:this={displayButton} type="button" aria-expanded={displayOpen} aria-controls="display" onclick={() => (displayOpen = !displayOpen)}>
        <span aria-hidden="true">Aa</span><span class="hidden">Display</span>
      </button>
    </span>
  </div>
  <!-- Over the text, so that the verse stays where it is when the choices open. -->
  <div id="display" class="card" hidden={!displayOpen}><DisplayOptions /></div>
</div>

<div style:--bar="{bar}px">

{#each text.sections as section (section.id)}
  {#if text.sections.length > 1}<h2>{section.title}</h2>{/if}
  {#each section.verses as verse (verse.id)}
    <VerseView {verse} title={verseTitle(verse, section)} onpick={(line, words) => pick(verse, line, words)} />
  {/each}
{/each}
</div>
</div>
</div>

<style>
  .review { color: var(--muted); }
  h2 { margin-bottom: 0.75rem; }
  .views { position: sticky; top: 0; z-index: 1; margin: 1rem 0 0; padding: 0.5rem 0; background: var(--paper); }
  .row { display: flex; align-items: center; justify-content: space-between; }
  /* The three choices and the button share one row, down to a small phone with wide letters. */
  .row :global(.options span) { padding: 0 clamp(0.25rem, 1.2vw, 0.9rem); font-size: clamp(0.75rem, 3.3vw, 1rem); }
  .tools { display: flex; flex: none; }
  .tools :global(.script) { min-width: 2.25rem; }
  .row button { flex: none; min-width: 2.25rem; padding: 0; border: 0; background: none; color: var(--accent); font: 700 1.2rem/2.75rem var(--verse); text-align: end; cursor: pointer; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  #display { position: absolute; inset: 100% 0 auto; max-height: 65vh; margin: 0; padding: 0.25rem 1.25rem; overflow: auto; box-shadow: 0 0.75rem 2rem rgb(24 14 8 / 0.25); }
  @media (min-width: 68rem) {
    .columns { display: grid; grid-template: auto 1fr / minmax(0, 1fr) 21rem; column-gap: 2.5rem; }
    .text { grid-area: 2 / 1; min-width: 0; }
    /* Room at the edges for the rings around what has the focus, and below for the bar that shows what is playing. */
    .side { grid-area: 1 / 2 / 3 / 3; position: sticky; top: 0; align-self: start; max-height: 100dvh; margin: 0 -0.5rem; padding: 0 0.5rem 4rem; overflow-y: auto; }
    .side :global(search) { margin-top: 0.5rem; }
  }
  @media print {
    .side, .views, .review, .start { display: none; }
    .columns { display: block; }
  }
</style>
