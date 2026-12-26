<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import type { Verse, Word } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import { stepVerse } from '../lib/keys'
  import { textPanels } from '../lib/plugins'
  import { holdInView } from '../lib/scroll'
  import StartReading from '../ekadashi/StartReading.svelte'
  import AaButton from '../lib/AaButton.svelte'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import { noteText } from '../library/opened.svelte'
  import { settings } from '../lib/settings.svelte'
  import { findText, findVerse, songStarting, texts, verseTitle } from '../lib/text'
  import { currentPlace, keepPlaceIn, KEY as PLACE, lastPlace, placeInHistory, returnTo, savePlace } from '../reader/place'
  import Elsewhere from '../reader/Elsewhere.svelte'
  import { chapterToOpen } from '../reader/chapter'
  import Contents from '../reader/Contents.svelte'
  import Search from '../reader/Search.svelte'
  import PageChoice from '../reader/PageChoice.svelte'
  import MarksKey from '../reader/MarksKey.svelte'
  import VerseView from '../reader/VerseView.svelte'
  import { allChoices } from '../reader/views'
  import WordDetails from '../reader/WordDetails.svelte'

  /** "text" and the id of a text, a verse id, or a verse id and a name number. */
  let { rest }: { rest: string[] } = $props()

  const target = $derived(findVerse(rest[0] ?? ''))
  const text = $derived(target?.text ?? findText(rest[1]) ?? texts[0]!)
  $effect(() => noteText(text.id))

  /** A long text shows one chapter at a time, so that a phone is not kept busy with all of it. */
  const chapter = $derived((void rest, text.byChapter) ? chapterToOpen(text, target?.verse) : undefined)
  // The address of the book opens the chapter read last, which is another one later. Back must return to this one.
  $effect(() => {
    if (chapter && !target) history.replaceState(history.state, '', `#/read/${chapter.verses[0]!.id}`)
  })
  /** The address this page is drawn for. While the chapter of a new address is on its way, the old one is still here, and its place must not be kept as the new one's. */
  let drawnFor = location.hash
  $effect(() => {
    void [rest, chapter]
    drawnFor = location.hash
  })
  const at = $derived(chapter ? text.sections.indexOf(chapter) : -1)
  const beside = $derived(chapter ? [{ way: '←', section: text.sections[at - 1] }, { way: '→', section: text.sections[at + 1] }] : [])

  let picked = $state.raw<{ verse: Verse; line: number; words: Word[] } | null>(null)

  /** Room for a second column. The same width is in the styles below. */
  const wide = new MediaQuery('(min-width: 68rem)')
  /** Too narrow for the four choices beside the buttons, so they fold into a list. The bar stays one row high. */
  const narrow = new MediaQuery('(max-width: 30rem)')
  let side: HTMLElement

  function pick(verse: Verse, line: number, words: Word[]) {
    picked = { verse, line, words }
    side.scrollTop = 0
  }

  let bar = $state(0)
  let row: HTMLElement
  /** Where the row of buttons ends while it is held at the top, below the phone's clock. */
  const barEnd = () => bar + (parseFloat(getComputedStyle(row).top) || 0)
  let waiting: ReturnType<typeof setTimeout> | undefined

  function noteScroll() {
    clearTimeout(waiting)
    waiting = setTimeout(() => {
      if (location.hash !== drawnFor) return
      // Turned, and not told yet: what is on the screen now is not where the reader was.
      if (window.innerWidth !== width) return noteResize()
      const place = currentPlace(barEnd())
      savePlace(place)
      if (place) keepPlaceIn(text.id, place.id)
    }, 150)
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
    const place = currentPlace(barEnd())
    settings.view = view
    await tick()
    returnTo(place)
  }

  /** Keeps the same verse in place when a display choice changes the length of the lines. */
  let drawn = false
  $effect.pre(() => {
    void [settings.size, settings.script, settings.second, settings.longMarks, settings.marks]
    if (!drawn) {
      drawn = true
      return
    }
    const place = currentPlace(barEnd())
    tick().then(() => requestAnimationFrame(() => returnTo(place)))
  })

  onMount(() => {
    // An address opens at its verse or title, unless the learner had already moved on from it.
    const place = placeInHistory()
    if (place) tick().then(() => returnTo(place))
    return () => clearTimeout(waiting)
  })

  /** Back can lead to another text or chapter while this page stays open. */
  let shown: unknown
  $effect(() => {
    const now = chapter ?? text
    if (shown && shown !== now) void tick().then(() => returnTo(placeInHistory()))
    shown = now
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
    if (line >= 0) pick(verse, line, verse.lines[line]!.words.filter((word) => word.name === name))
  })
</script>

<svelte:window onscroll={noteScroll} onresize={noteResize} onkeydown={stepVerse} />

<div class="columns">
<div>
<h1>{text.title}</h1>
<LanguageTag language={text.language} />
<p class="start"><a class="go" href="#/list/text/{text.id}">All verses</a></p>
<p class="review">Tap a word for its parts and meaning.</p>
{#if text.id === 'vsn'}<p class="start"><StartReading /> <a class="go" href="#/ekadashi">Ekadashi days</a></p>{/if}
{#each textPanels as { component: Panel }, i (i)}<Panel {text} />{/each}

</div>

<!-- Above the text on a narrow screen. Beside it on a wide one, where it stays in view. -->
<div class="side" bind:this={side}>
  <Search />
  <p><a class="go" href="#/library/for=read">Choose another book</a></p>
  {#if picked}
    {#key [picked, wide.current]}<WordDetails {...picked} beside={wide.current} onclose={() => (picked = null)} />{/key}
  {/if}
  {#if !picked || !wide.current}<Contents {text} beside={wide.current} />{/if}
</div>

<div class="text">
{#if settings.view === 'easy' || settings.view === 'both'}<MarksKey />{/if}

<div class="views" bind:this={row} bind:offsetHeight={bar}>
  <div class="row">
    {#if narrow.current}
      <select aria-label="View" bind:value={() => settings.view, changeView}>
        {#each allChoices as { value, label } (value)}<option {value}>{label}</option>{/each}
      </select>
    {:else}<Choice label="View" hideLabel options={allChoices} bind:value={() => settings.view, changeView} />{/if}
    <span class="tools">
      <AaButton />
      <DisplayButton>{#snippet page()}<PageChoice />{/snippet}</DisplayButton>
    </span>
  </div>
  <Elsewhere key={PLACE} there={() => lastPlace()?.id} here={() => currentPlace(bar)?.id} />
</div>

<div style:--bar="{bar}px">

{#each chapter ? [chapter] : text.sections as section (section.id)}
  {#if text.sections.length > 1}<h2>{section.title}</h2>{/if}
  {#each section.verses as verse (verse.id)}
    {const song = $derived(songStarting(section, verse))}
    {#if song}<p class="song">Song {song}</p>{/if}
    <VerseView {verse} title={verseTitle(verse, section)} onpick={(line, words) => pick(verse, line, words)} />
  {/each}
{/each}
{#if chapter}
  <nav class="chapters" aria-label="Chapters">
    {#each beside as { way, section } (way)}
      {#if section}<a href="#/read/{section.verses[0]!.id}">{#if way === '←'}<span aria-hidden="true">←</span>{/if}{section.title}{#if way === '→'}<span aria-hidden="true">→</span>{/if}</a>{/if}
    {/each}
  </nav>
{/if}
</div>
</div>
</div>

<style>
  .start { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.25rem; margin: 0.5rem 0; line-height: 3rem; }
  .review { color: var(--muted); }
  .chapters { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1.5rem; padding: 1rem 0; border-top: 1px solid var(--line); line-height: 3rem; }
  .chapters a { display: inline-flex; gap: 0.4rem; }
  .chapters a:only-child:last-child { margin-inline: auto 0; }
  h2 { margin-bottom: 0.75rem; }
  .song { margin: 1.5rem 0 0.5rem; color: var(--accent); font: 600 1.1rem var(--ui); }
  .views { position: sticky; top: var(--above); z-index: 1; margin: 1rem 0 0; padding: 0.5rem 0; background: var(--paper); }
  .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; }
  /* The choices share a row with the buttons where there is room. On a phone they are a list. */
  .row :global(.options span) { padding: 0 clamp(0.25rem, 1.2vw, 0.9rem); font-size: clamp(0.75rem, 3.3vw, 1rem); }
  /* The outer screen of a folding phone. */
  @media (max-width: 21.5rem) {
    .row { margin: 0 -0.5rem; }
    .tools :global(button) { min-width: 2rem; }
  }
  .tools { display: flex; flex: none; margin-left: auto; }
  .tools > :global(.aa) { min-width: 2.25rem; }
  @media (min-width: 68rem) {
    .columns { display: grid; grid-template: auto 1fr / minmax(0, 1fr) 21rem; column-gap: 2.5rem; }
    .text { grid-area: 2 / 1; min-width: 0; }
    /* Room at the edges for the rings around what has the focus, and below for the bar that shows what is playing. */
    .side { grid-area: 1 / 2 / 3 / 3; position: sticky; top: var(--above); align-self: start; max-height: calc(100dvh - var(--above)); margin: 0 -0.5rem; padding: 0 0.5rem 4rem; overflow-y: auto; }
    .side :global(search) { margin-top: 0.5rem; }
  }
  @media print {
    .side, .views, .review, .start, .chapters { display: none; }
    .columns { display: block; }
  }
</style>
