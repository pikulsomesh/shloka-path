<script lang="ts">
  import { onMount, tick } from 'svelte'
  import Choice from '../lib/Choice.svelte'
    import { texts, verseTitle } from '../lib/text'
  import MarksKey from '../reader/MarksKey.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { savedPlace, savedView, savePlace, saveView, type ReadingView } from './saved'
  import { keepScreenOn, type ScreenState } from './wake-lock'

  const text = texts.find(({ id }) => id === 'vsn')!
  const namesHere = new Set(text.verses.flatMap(({ lines }) => lines.flatMap(({ words }) => words.flatMap(({ name }) => name ?? [])))).size

  let view = $state<ReadingView>(savedView())
  let screen = $state<ScreenState>('asking')
  let page: HTMLElement
  let ready = false
  let waiting = false

  const screenMessages: Record<ScreenState, string> = {
    asking: '',
    on: 'The screen stays on while this page is open.',
    unavailable: 'This browser will not keep the screen on. You can set a longer screen timeout on your device.',
  }

  const articles = () => [...page.querySelectorAll<HTMLElement>('article')]

  /** The verse at the top of the screen, or none before the first verse. */
  function verseOnScreen(): string | null {
    const passed = articles().filter((article) => article.getBoundingClientRect().top <= 80)
    return passed.at(-1)?.id ?? null
  }

  function onscroll() {
    if (!ready || waiting) return
    waiting = true
    requestAnimationFrame(() => {
      waiting = false
      if (ready) savePlace(verseOnScreen())
    })
  }

  /** Keeps the same verse at the top when the lines change length. */
  async function changeView(next: ReadingView) {
    const verse = verseOnScreen()
    view = next
    saveView(next)
    await tick()
    if (verse) document.getElementById(verse)?.scrollIntoView()
  }

  function finish() {
    ready = false
    savePlace(null)
  }

  onMount(() => {
    const place = savedPlace()
    // Lines move while the typefaces load, so the place is found after that.
    document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        const verse = place && page && document.getElementById(place)
        if (verse) verse.scrollIntoView()
        else window.scrollTo(0, 0)
        ready = true
      }),
    )
    const letScreenSleep = keepScreenOn((state) => (screen = state))
    return () => {
      ready = false
      letScreenSleep()
    }
  })
</script>

<svelte:window {onscroll} />

<div bind:this={page} class="page">
  <p><a href="#/ekadashi">Back to Ekadashi dates</a></p>
  <h1>{text.title}</h1>
  <p class="quiet" role="status">{screenMessages[screen]}</p>
  {#if namesHere < 1000}
    <p class="quiet">The text is still being added. {namesHere} of the 1,000 names are here so far.</p>
  {/if}
  {#if text.verses.some(({ review }) => review.breaks === 'unreviewed')}
    <p class="quiet">Verses marked “Unreviewed” have word breaks that no person has checked yet.</p>
  {/if}
  <Choice
    label="View"
    hideLabel
    options={[{ value: 'easy', label: 'Easy to say' }, { value: 'printed', label: 'As printed' }]}
    bind:value={() => view, changeView}
  />
  <MarksKey />

  {#each text.sections as section (section.id)}
    <h2>{section.title}</h2>
    {#each section.verses as verse (verse.id)}
      <article id={verse.id} aria-label={verseTitle(verse, section)}>
        {#if verse.number || verse.review.breaks === 'unreviewed'}
          <p class="note">
            {verse.number ?? ''}
            {#if verse.review.breaks === 'unreviewed'}<span class="label">Unreviewed</span>{/if}
          </p>
        {/if}
        {#if verse.speaker}<div class="speaker"><SanskritLine line={verse.speaker} {view} metre="prose" /></div>{/if}
        {#each verse.lines as line, i (i)}
          <SanskritLine {line} {view} metre={verse.metre} end={i === verse.lines.length - 1 ? '॥' : '।'} />
        {/each}
      </article>
    {/each}
  {/each}

  <p class="end"><a class="finish" href="#/ekadashi" onclick={finish}>Finish the reading</a></p>
</div>

<style>
  .page { max-width: 44rem; margin: 0 auto; --line-size: 1.5rem; }
  .quiet, .note, .speaker { color: var(--muted); }
  h2 { margin: 2.5rem 0 0.5rem; }
  article { padding: 0.75rem 0; scroll-margin-top: 1rem; }
  .note { display: flex; align-items: baseline; gap: 0.6rem; margin: 0; font-size: 0.85rem; }
  .label { font-size: 0.8rem; color: var(--mark); background: var(--mark-wash); padding: 0.1rem 0.5rem; border-radius: 1rem; }
  .end { margin: 2.5rem 0 1rem; }
  .finish { display: inline-block; padding: 0 1.4rem; line-height: 3rem; border-radius: 0.6rem; background: var(--ink); color: var(--paper); text-decoration: none; font-weight: 600; }
</style>
