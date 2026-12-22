<script lang="ts">
  import { dandaAfter } from '../lib/metre'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import { findVerse } from '../lib/text'
  import type { Rating } from '../progress/format'
  import { wordsOf } from '../progress/path'
  import { progress } from '../progress/progress.svelte'
  import Rate from '../progress/Rate.svelte'
  import { dueJoins, joinStates } from '../progress/schedule'
  import Unreviewed from '../progress/Unreviewed.svelte'
  import { levelOf, titleOf } from '../progress/verses'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { joinAfter, nextJoin, SAME_ENDING, type Join } from './joins'
  import { isKnown } from './next'

  /** Shows how one verse ends, and asks how the next one begins. */
  let { join, saved, onsave }: {
    join: Join
    /** Whether the learner comes here from a join that was just saved. */
    saved: boolean
    onsave: () => void
  } = $props()

  const { from, to } = $derived(join)
  const last = $derived(from.lines.length - 1)
  const ending = $derived(SAME_ENDING.includes(from.id) ? [last - 1, last] : [last])
  const words = $derived(wordsOf(to)[0]!)
  const view = $derived(settings.view === 'printed' ? 'printed' : 'easy')

  let stage = $state<'say' | 'compare' | 'missed'>('say')
  /** Words the learner has tapped: once for the first syllable, twice for the whole word. */
  let tapped = $state<Record<number, 'start' | 'shown'>>({})
  let shownLines = $state<HTMLElement>()

  const hidden = $derived.by(() => {
    const blanks = new Map<number, 'word' | 'start'>()
    if (stage !== 'say') return blanks
    for (const at of words.keys()) if (tapped[at] !== 'shown') blanks.set(at, tapped[at] ?? 'word')
    return blanks
  })

  const next = $derived.by(() => {
    const again = dueJoins(progress.saved.events, progress.today).flatMap((after) => joinAfter(after) ?? [])
    return again.find((each) => each !== join)
      ?? nextJoin(findVerse(from.id)!.text.id, joinStates(progress.saved.events), (verse) => isKnown(progress.done, verse), from)
  })
  const nextPage = $derived(`#/what-next${next ? `/${next.from.id}` : ''}`)

  /** The button that was pressed is gone, so the keyboard carries on from the lines. */
  const toLines = () => shownLines?.focus({ preventScroll: true })

  function reveal(at: number) {
    if (tapped[at]) {
      tapped[at] = 'shown'
      toLines()
    } else tapped[at] = 'start'
  }

  function show(to: typeof stage) {
    stage = to
    tapped = {}
    toLines()
  }

  async function save(rating: Rating) {
    await progress.record({ kind: 'join', after: from.id, rating })
    if (rating === 'missed') return show('missed')
    onsave()
    location.hash = nextPage
  }
</script>

<p class="back"><a href="#/what-next">What comes next?</a></p>
<div class="head"><h1>After {titleOf(from)}</h1><ScriptButton /></div>
{#if from.number}<p class="level">{levelOf(from)?.title}</p>{/if}

<p class="message" role="status">
  {#if stage === 'missed'}Say the two lines together a few times, without stopping between them. They come back tomorrow.
  {:else if stage === 'compare'}Compare it with what you said.
  {:else if saved}Saved. Now this one: say the line aloud, and go straight on into the next verse.
  {:else}Say this line aloud, and go straight on into the next verse.{/if}
</p>

<div class="lines" data-testid="what-next" tabindex="-1" bind:this={shownLines}>
  {#each ending as at (at)}<SanskritLine line={from.lines[at]!} {view} metre={from.metre} end={dandaAfter(from, at)} />{/each}
  <h2>{titleOf(to)}</h2>
  {#if to.speaker}<div class="speaker"><SanskritLine line={to.speaker} {view} metre="prose" /></div>{/if}
  <SanskritLine line={to.lines[0]!} {view} metre={to.metre} end={dandaAfter(to, 0)} {hidden} onreveal={reveal} />
</div>

{#if stage === 'say'}
  <div class="row"><button type="button" class="progress-button main" onclick={() => show('compare')}>I have said it</button></div>
  <p class="note">Tap a blank for its first syllable, and again for the word.</p>
{:else if stage === 'compare'}
  <Rate {save} />
{:else}
  <div class="row">
    <button type="button" class="progress-button main" onclick={() => show('say')}>Try again</button>
    <a class="progress-button" href={nextPage}>Go on</a>
  </div>
  <p><a class="go" href="#/verse/{to.id}">Open {titleOf(to)}</a></p>
{/if}
{#if view === 'easy'}<Unreviewed verse={from.review.breaks === 'unreviewed' ? from : to} />{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .level { margin: 0; color: var(--muted); }
  .message { min-height: 3.1em; margin: 0.75rem 0 0; }
  .lines { --line-size: 1.6rem; margin: 0.75rem 0 1.25rem; }
  .lines:focus { outline: none; }
  h2 { margin: 1.25rem 0 0.35rem; font-size: 1rem; font-weight: 600; color: var(--muted); }
  .speaker { --line-size: 1.25rem; color: var(--muted); }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 0.75rem; }
  .note { margin: 0; color: var(--muted); }
</style>
