<script lang="ts">
  import { onDestroy } from 'svelte'
  import Choice from '../lib/Choice.svelte'
  import '../progress/buttons.css'
  import { sharedPlayer } from '../player/player.svelte'
  import { judgeTaps, notesFor, playBeat, QUARTER, type Beat } from './beat'
  import { lineOf, names } from './examples'
  import Syllables from './Syllables.svelte'
  import { syllablesOf } from './syllables'
  import TapPad from './TapPad.svelte'

  /** Verses 54 and 92 have a syllable too many in one line, so they would not show the pattern. */
  const verses = Array.from({ length: 107 }, (_, i) => i + 1).filter((n) => n !== 54 && n !== 92)
  /** Seconds for one beat. */
  const speeds = { slow: 0.4, steady: 0.25 }

  let place = $state(0)
  let speed = $state<keyof typeof speeds>('slow')
  let now = $state<number>()
  let beat: Beat | undefined
  /** When each syllable was tapped, while the pad is open. Nothing of it is kept. */
  let taps = $state.raw<number[]>()

  const verse = $derived(lineOf(names(verses[place]!), 0).verse)
  const quarters = $derived(
    verse.lines.flatMap(({ printed }) => {
      const syllables = syllablesOf(printed)
      return [syllables.slice(0, QUARTER), syllables.slice(QUARTER)]
    }),
  )
  const all = $derived(quarters.flat())
  const judged = $derived(taps?.length === all.length ? judgeTaps(all, taps) : undefined)
  /** The syllable that sounds, or the one to tap next. */
  const marked = $derived(taps ? taps.length : now)

  function stop() {
    beat?.stop()
    beat = undefined
    now = undefined
  }

  function play() {
    sharedPlayer().pause()
    taps = undefined
    now = -1
    beat = playBeat(notesFor(all, speeds[speed]), (index) => (now = index), stop)
  }

  function tap() {
    stop()
    sharedPlayer().pause()
    taps = []
  }

  function another() {
    stop()
    if (taps) taps = []
    place = (place + 1) % verses.length
  }

  onDestroy(stop)
</script>

<h3>Verse {verse.number}</h3>
{#each quarters as syllables, q (q)}
  <Syllables {syllables} now={marked === undefined ? undefined : marked - q * QUARTER} verdicts={judged?.verdicts.slice(q * QUARTER, (q + 1) * QUARTER)} />
{/each}
{#if taps}
  <TapPad syllables={all} count={taps.length} {judged} ontap={(at) => { if (taps && !judged) taps = [...taps, at] }} />
{/if}
<div class="buttons">
  <button type="button" class="progress-button" onclick={() => (now === undefined ? play() : stop())}>{now === undefined ? 'Play the beat' : 'Stop'}</button>
  <button type="button" class="progress-button" onclick={tap}>{taps ? 'Start again' : 'Tap it yourself'}</button>
  <button type="button" class="progress-button" onclick={another}>Another verse</button>
</div>
<Choice
  label="Speed of the beat"
  options={[{ value: 'slow', label: 'Slow' }, { value: 'steady', label: 'Steady' }]}
  bind:value={() => speed, (value) => { stop(); speed = value }}
/>

<style>
  h3 { margin-top: 1rem; font-size: 1.15rem; }
  .buttons { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1.25rem 0; }
</style>
