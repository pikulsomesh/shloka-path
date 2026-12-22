<script lang="ts">
  import { onMount, tick } from 'svelte'
  import type { Verse, Word } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import DisplayOptions from '../lib/DisplayOptions.svelte'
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

  let bar = $state(0)
  let displayOpen = $state(false)
  let displayButton: HTMLButtonElement
  let waiting: ReturnType<typeof setTimeout> | undefined

  function noteScroll() {
    clearTimeout(waiting)
    waiting = setTimeout(() => savePlace(currentPlace(bar)), 150)
  }

  /** Keeps the verse in place when a tablet is turned or its window is resized, which Safari does not do by itself. */
  let width = window.innerWidth
  function noteResize() {
    if (window.innerWidth === width) return
    width = window.innerWidth
    const place = window.scrollY > 0 && placeInHistory()
    if (place) returnTo({ ...place, top: Math.min(place.top, window.innerHeight / 2) })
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
    if (line >= 0) picked = { verse, line, words: verse.lines[line]!.words.filter((word) => word.name === name) }
  })
</script>

<svelte:window onscroll={noteScroll} onresize={noteResize} onkeydown={closeOnEscape} />

<h1>{text.title}</h1>
<p class="review">Tap a word for its parts and meaning. Word breaks marked “Unreviewed” have not been checked by a person yet.</p>
{#if text.id === 'vsn'}<p><a href="#/ekadashi/read">Start the full reading</a></p>{/if}
{#each textPanels as { component: Panel }, i (i)}<Panel {text} />{/each}

<Search />
<Contents {text} />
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
  .row { display: flex; align-items: center; justify-content: space-between; }
  /* The three choices and the button share one row, down to a small phone with wide letters. */
  .row :global(.options span) { padding: 0 clamp(0.25rem, 1.2vw, 0.9rem); font-size: clamp(0.75rem, 3.3vw, 1rem); }
  .tools { display: flex; flex: none; }
  .tools :global(.script) { min-width: 2.25rem; }
  .row button { flex: none; min-width: 2.25rem; padding: 0; border: 0; background: none; color: var(--accent); font: 700 1.2rem/2.75rem var(--verse); text-align: end; cursor: pointer; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  #display { position: absolute; inset: 100% 0 auto; max-height: 65vh; margin: 0; padding: 0.25rem 1.25rem; overflow: auto; box-shadow: 0 0.75rem 2rem rgb(24 14 8 / 0.25); }
</style>
