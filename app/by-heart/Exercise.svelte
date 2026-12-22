<script lang="ts">
  import { untrack } from 'svelte'
  import type { Verse } from '../../content/types'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { sharedPlayer } from '../player/player.svelte'
  import { recordedVerse } from '../player/source'
  import VersePlayer from '../player/VersePlayer.svelte'
  import type { Rating, WordKey } from '../progress/format'
  import { progress } from '../progress/progress.svelte'
  import { levelOf, titleOf } from '../progress/verses'
  import VerseText from '../progress/VerseText.svelte'
  import { joinAfter } from './joins'
  import { nextToLearn, toSayAgain } from './next'
  import Recall from './Recall.svelte'

  let { verse }: { verse: Verse } = $props()

  let whole = $state(untrack(() => progress.dueVerses.includes(verse.id)))
  let saved = $state(false)

  const again = $derived(toSayAgain(progress.dueVerses).find((each) => each !== verse))
  const next = $derived(again ?? nextToLearn(progress.done, verse))

  async function save(rating: Rating, hard: WordKey[]) {
    await progress.record({ kind: 'step', verse: verse.id, step: 'memory', rating, ...(hard.length > 0 && { words: hard }) })
    saved = rating !== 'missed'
  }

  function repeat() {
    whole = true
    saved = false
  }

  /** Reciting is for the learner's own voice, so the recording stops once words are hidden. */
  const stopAfter = () => () => {
    const player = sharedPlayer()
    if (player.item?.verse.id === verse.id) player.stop()
  }
</script>

<p class="back"><a href="#/by-heart">Learn by heart</a></p>
<div class="head"><h1>{titleOf(verse)}</h1><ScriptButton /></div>
{#if !verse.number || levelOf(verse)?.number}<p class="level">{levelOf(verse)?.title}</p>{/if}

{#if saved}
  <p role="status">Saved. This verse comes back on the Learn by heart page when it is time to say it again.</p>
  <VerseText {verse} view="whole" />
  <div class="row">
    {#if next}<a class="progress-button main" href="#/by-heart/{next.id}">{again ? 'Say again' : 'Next'}: {titleOf(next)}</a>{/if}
    <button type="button" class="progress-button" onclick={repeat}>Say it once more</button>
  </div>
  {#if joinAfter(verse.id)}<p><a class="go" href="#/what-next/{verse.id}">What comes next after this verse?</a></p>{/if}
{:else}
  <Recall {verse} {whole} {save}>
    {#snippet whileWhole()}
      {#if recordedVerse(verse.id)}<div class="player" {@attach stopAfter}><VersePlayer verse={verse.id} /></div>{/if}
    {/snippet}
  </Recall>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .level { margin: 0; color: var(--muted); }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; }
  .player { margin: 1.25rem 0; }
</style>
