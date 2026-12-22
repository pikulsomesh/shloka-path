<script lang="ts">
  import { onMount, tick } from 'svelte'
  import Choice from '../lib/Choice.svelte'
  import DisplayOptions from '../lib/DisplayOptions.svelte'
  import { stepVerse } from '../lib/keys'
  import { dandaAfter } from '../lib/metre'
  import { holdInView } from '../lib/scroll'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import { texts, verseTitle, type Section } from '../lib/text'
  import { progress } from '../progress/progress.svelte'
  import Elsewhere from '../reader/Elsewhere.svelte'
  import PageChoice from '../reader/PageChoice.svelte'
  import MarksKey from '../reader/MarksKey.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import SecondLine from '../reader/SecondLine.svelte'
  import { cameFrom } from './came-from'
  import { CLOSING, PLACE, savedPlace, savedView, savePlace, saveView, type ReadingView } from './saved'
  import { keepScreenOn, type ScreenState } from './wake-lock'
  import { t } from '../lib/labels'

  let { onfinish }: { onfinish: () => void } = $props()

  const from = cameFrom()
  const text = texts.find(({ id }) => id === 'vsn')!
  const closing = texts.filter(({ id }) => CLOSING.includes(id))
  const isUnreviewed = (section: Section) => section.verses.every(({ review }) => review.breaks === 'unreviewed')
  const namesHere = new Set(text.verses.flatMap(({ lines }) => lines.flatMap(({ words }) => words.flatMap(({ name }) => name ?? [])))).size

  let view = $state<ReadingView>(savedView())
  let screen = $state<ScreenState>('asking')
  let page: HTMLElement
  let ready = false
  let waiting = false

  let place = $state('')
  let displayOpen = $state(false)
  let finishing = $state<'no' | 'saving' | 'failed'>('no')

  /** Where a verse is in the text, such as "Verse 43 of 107". */
  function describe(id: string | null): string {
    const section = text.sections.find(({ verses }) => verses.some((verse) => verse.id === id))
    const verse = section?.verses.find((item) => item.id === id)
    if (!section || !verse) return ''
    return section.id === 'names' ? t`Verse ${verse.number} of ${section.verses.at(-1)?.number}` : section.title
  }

  const articles = () => [...page.querySelectorAll<HTMLElement>('article')]

  function lineBelowBar(): number {
    const first = page.querySelector('article')
    return first ? parseFloat(getComputedStyle(first).scrollMarginTop) + 24 : 0
  }

  /** The verse at the top of the screen, below the bar, or none before the first verse. A verse counts from less than one
      row below the bar, because a typeface that arrives late moves the lines by a few pixels. */
  function verseOnScreen(): string | null {
    const line = lineBelowBar()
    return articles().findLast((article) => article.getBoundingClientRect().top <= line)?.id ?? null
  }

  function remember() {
    const verse = verseOnScreen()
    savePlace(verse)
    place = describe(verse)
  }

  /** Where the reader has gone before the typefaces are here, and how far down the screen that verse stands. */
  let early: { verse: HTMLElement; top: number } | undefined

  /** How far down the page each verse stood at the last look, and how far the page was scrolled then. */
  let stood: { verse: HTMLElement; top: number }[] = []
  let scrolled = 0

  /** Looks in every frame, after every scroll and at the arrival of every typeface. A typeface can arrive between a scroll
      and the news of it, and by then another verse is on the screen than the one the reader went to. */
  function look() {
    if (ready || !page) return
    const now = articles().map((verse) => ({ verse, top: verse.getBoundingClientRect().top + window.scrollY }))
    if (window.scrollY !== scrolled) {
      // A browser that keeps the verse in place by itself has scrolled for the new lines too, so there the new places count.
      const anchored = getComputedStyle(document.documentElement).overflowAnchor === 'auto'
      const line = window.scrollY + lineBelowBar()
      const verse = (anchored ? now : stood).findLast(({ top }) => top <= line)
      early = verse && { verse: verse.verse, top: verse.top - window.scrollY }
    }
    stood = now
    scrolled = window.scrollY
  }

  function lookInEveryFrame() {
    look()
    if (!ready && page) requestAnimationFrame(lookInEveryFrame)
  }

  function onscroll() {
    look()
    if (!ready || waiting || keepWhenTurned() || holding) return
    waiting = true
    requestAnimationFrame(() => {
      waiting = false
      if (ready && !holding && !keepWhenTurned()) remember()
    })
  }

  /** How many times a verse is being held in place. The page moves meanwhile, so its place is noted only afterwards. */
  let holding = 0
  async function hold(verse: string | null) {
    const article = verse && document.getElementById(verse)
    if (!article) return
    holding++
    await holdInView(article)
    holding--
    if (ready && !holding && !keepWhenTurned()) remember()
  }

  /** The same when a tablet is turned or its window is resized. The page has moved by now, so this uses the place noted
      before. The browser may report the movement before the new size, so both ask here. */
  let width = document.documentElement.clientWidth
  function keepWhenTurned(): boolean {
    const now = document.documentElement.clientWidth
    if (!ready || now === width) return false
    width = now
    if (window.scrollY > 0) void hold(savedPlace())
    return true
  }

  /** Keeps the same verse at the top when a display choice changes the length of the lines. */
  $effect.pre(() => {
    void [view, settings.size, settings.script, settings.second, settings.longMarks, settings.marks]
    if (!ready) return
    const verse = verseOnScreen()
    tick().then(() => hold(verse))
  })

  $effect(() => saveView(view))

  /** Counts as a full reading, because the learner says so. The place is kept if it could not be saved. */
  async function finish() {
    finishing = 'saving'
    try {
      await progress.record({ kind: 'reading', text: text.id })
    } catch {
      finishing = 'failed'
      return
    }
    ready = false
    savePlace(null)
    onfinish()
    location.hash = '#/ekadashi'
  }

  onMount(() => {
    const saved = savedPlace()
    // Lines move while the typefaces load, so the place is found after that, unless the reader has moved on by then.
    let touched = false
    const hands = new AbortController()
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
      window.addEventListener(type, () => (touched = true), { signal: hands.signal, passive: true })
    lookInEveryFrame()
    for (const face of document.fonts) face.loaded.then(look, () => {})
    document.fonts.ready.then(() =>
      requestAnimationFrame(async () => {
        hands.abort()
        const verse = saved && page && document.getElementById(saved)
        const moved = touched && window.scrollY > 0
        if (moved) {
          await tick()
          // Safari does not keep the verse in place when the lines above it take another height.
          if (early) await holdInView(early.verse, early.top)
        }
        else if (verse) await holdInView(verse)
        else window.scrollTo(0, 0)
        if (!page) return
        ready = true
        if (moved) remember()
        else place = describe(verseOnScreen())
      }),
    )
    const letScreenSleep = keepScreenOn((state) => (screen = state))
    return () => {
      ready = false
      hands.abort()
      letScreenSleep()
    }
  })
</script>

<svelte:window {onscroll} onresize={keepWhenTurned} onkeydown={stepVerse} />

<div bind:this={page} class="page">
  <div class="bar">
    <div class="row">
      <a class="chip" href={from}>Close</a>
      <span class="place">{place}</span>
      <span class="tools">
        <ScriptButton />
        <button type="button" aria-expanded={displayOpen} aria-controls="display" onclick={() => (displayOpen = !displayOpen)}>
          <span aria-hidden="true">Aa</span><span class="hidden">Display</span>
        </button>
      </span>
    </div>
    <Elsewhere key={PLACE} there={savedPlace} here={verseOnScreen} />
    <div id="display" hidden={!displayOpen}>
      <PageChoice />
      <Choice
        label="View"
        options={[{ value: 'easy', label: 'Easy to say' }, { value: 'printed', label: 'As printed' }]}
        bind:value={view}
      />
      <DisplayOptions />
    </div>
  </div>
  <h1>{text.title}</h1>
  {#if namesHere < 1000}
    <p class="quiet">The text is still being added. {namesHere} of the 1,000 names are here so far.</p>
  {/if}
  <p class="quiet">
    {#if text.verses.some(({ review }) => review.breaks === 'unreviewed')}
      “Unreviewed” means that the word breaks are not checked by a person yet.
    {/if}
    {#if screen === 'unavailable'}
      This browser will not keep the screen on, so you may want a longer screen timeout on your device.
    {/if}
  </p>
  <MarksKey />

  {#each text.sections as section (section.id)}
    <h2>{section.title} {#if isUnreviewed(section)}<a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}</h2>
    {#each section.verses as verse (verse.id)}
      <article id={verse.id} style:--lines={verse.lines.length} aria-label={verseTitle(verse, section)}>
        {#if verse.number || (verse.review.breaks === 'unreviewed' && !isUnreviewed(section))}
          <p class="note">
            {verse.number ?? ''}
            {#if verse.review.breaks === 'unreviewed' && !isUnreviewed(section)}<span class="unreviewed">Unreviewed</span>{/if}
          </p>
        {/if}
        {#if verse.speaker}<div class="speaker"><SanskritLine line={verse.speaker} {view} metre="prose" /></div>{/if}
        {#each verse.lines as line, i (i)}
          <SanskritLine {line} {view} metre={verse.metre} end={dandaAfter(verse, i)} />
          <SecondLine {line} {view} />
        {/each}
      </article>
    {/each}
  {/each}

  <p class="end"><button class="filled" type="button" disabled={finishing === 'saving'} onclick={finish}>Finish the reading</button></p>
  <p role="status">{finishing === 'failed' ? 'The reading could not be saved on this device. Please try again.' : ''}</p>
  {#if closing.length > 0}
    <p>Closing stotrams:</p>
    <ul>
      {#each closing as stotram (stotram.id)}<li><a class="go" href="#/read/{stotram.verses[0]?.id}">{stotram.title}</a></li>{/each}
    </ul>
  {/if}
</div>

<style>
  /* Wider with larger letters, so that half a verse still fits on one row where there is room. */
  .page { max-width: calc(44rem * max(1, var(--scale))); margin: 0 auto; --line-size: 1.5rem; }
  .bar { position: sticky; top: 0; z-index: 1; margin-bottom: 1rem; padding-top: env(safe-area-inset-top); background: var(--paper); border-bottom: 1px solid var(--line); }
  .row { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 1rem; }
  .row a, .row button { line-height: 2.75rem; min-width: 2.75rem; }
  .row button { padding: 0; border: 0; background: none; color: var(--accent); font: 700 1.2rem/2.75rem var(--verse); cursor: pointer; }
  .tools { display: flex; }
  .place { overflow: hidden; text-align: center; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  #display { max-height: 65vh; overflow: auto; padding: 0.75rem 0; }
  .quiet, .note, .speaker { color: var(--muted); }
  h2 { margin: 2.5rem 0 0.5rem; }
  /* Verses far from the screen are laid out only when they come near it. Without scroll anchoring they would jump. */
  @supports (overflow-anchor: auto) {
    /* A close guess at the height until then: the number, and its lines, which take two rows each on a phone. */
    article { --rows: 1; content-visibility: auto; contain-intrinsic-size: auto calc(1.9rem + var(--lines) * (var(--rows) * 1.75 + 0.35) * 1.5rem * var(--scale)); }
  }
  @media (max-width: 40rem) {
    article { --rows: 2; }
  }
  @media (min-width: 60rem) {
    article { --rows: 1.15; } /* The letters are larger there. */
  }
  article { padding: 0.75rem 0; scroll-margin-top: calc(3.5rem + env(safe-area-inset-top)); }
  h2 .unreviewed { vertical-align: middle; white-space: nowrap; }
  .note { display: flex; align-items: baseline; gap: 0.6rem; margin: 0; font-size: 0.85rem; }
  .end { margin: 2.5rem 0 1rem; }
  /* A tablet often stands an arm's length away, so the lines fill its width. */
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) {
    .page { max-width: 58rem; --line-size: clamp(1.5rem, 3.3vw, 1.8rem); }
    .note { font-size: 1rem; }
    .row button, .row a { min-width: 3.25rem; }
  }
  @media print {
    .bar, .quiet { display: none; }
    .page { max-width: none; }
  }
</style>
