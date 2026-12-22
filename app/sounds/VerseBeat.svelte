<script lang="ts">
  import { onDestroy } from 'svelte'
  import Choice from '../lib/Choice.svelte'
  import '../progress/buttons.css'
  import { sharedPlayer } from '../player/player.svelte'
  import { notesFor, playBeat, type Beat } from './beat'
  import { lineOf, names } from './examples'
  import Syllables from './Syllables.svelte'
  import { syllablesOf } from './syllables'

  /** Verses 54 and 92 have a syllable too many in one line, so they would not show the pattern. */
  const verses = Array.from({ length: 107 }, (_, i) => i + 1).filter((n) => n !== 54 && n !== 92)
  /** Seconds for one beat. */
  const speeds = { slow: 0.4, steady: 0.25 }

  let place = $state(0)
  let speed = $state<keyof typeof speeds>('slow')
  let now = $state<number>()
  let beat: Beat | undefined

  const verse = $derived(lineOf(names(verses[place]!), 0).verse)
  const quarters = $derived(
    verse.lines.flatMap(({ printed }) => {
      const syllables = syllablesOf(printed)
      return [syllables.slice(0, 8), syllables.slice(8)]
    }),
  )

  function stop() {
    beat?.stop()
    beat = undefined
    now = undefined
  }

  function play() {
    sharedPlayer().pause()
    now = -1
    beat = playBeat(notesFor(quarters.flat(), speeds[speed]), (index) => (now = index), stop)
  }

  function another() {
    stop()
    place = (place + 1) % verses.length
  }

  onDestroy(stop)
</script>

<h3>Verse {verse.number}</h3>
{#each quarters as syllables, q (q)}
  <Syllables {syllables} now={now === undefined ? undefined : now - q * 8} />
{/each}
<div class="buttons">
  <button type="button" class="progress-button" onclick={() => (now === undefined ? play() : stop())}>{now === undefined ? 'Play the beat' : 'Stop'}</button>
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
