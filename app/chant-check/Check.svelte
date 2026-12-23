<script lang="ts">
  import '../progress/buttons.css'
  import { onMount } from 'svelte'
  import type { Verse } from '../../content/types'
  import { checkTake, padSilence, SAMPLE_RATE, toWav } from '../coach/audio'
  import { LISTENING, TAKE } from '../coach/messages'
  import { Recorder, RecorderError } from '../coach/recorder'
  import { scoreLine } from '../coach/score'
  import { offerVoice } from '../device-voice/offer'
  import SoundNote from '../device-voice/SoundNote.svelte'
  import { t } from '../lib/labels'
  import { dandaAfter } from '../lib/metre'
  import { playerSession } from '../player/session.svelte'
  import { couldBeMade, recordedVerse } from '../player/source'
  import { titleOf, verseAfter } from '../progress/verses'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { ear } from './ear.svelte'
  import Ready from './Ready.svelte'
  import Result from './Result.svelte'
  import { shownSyllables, type Shown } from './syllables'

  let { verse }: { verse: Verse } = $props()

  const TOLD = 'shloka-path-ear-told'

  const session = playerSession()
  const { player } = session

  let index = $state(0)
  let phase = $state<'idle' | 'starting' | 'recording' | 'checking'>('idle')
  let loudness = $state(0)
  let message = $state('')
  let result = $state.raw<{ syllables: Shown[]; extras: string[]; fix: number } | undefined>()
  /** How many syllables were to fix in the try before this one. */
  let before = $state<number | undefined>()
  let playback = $state('')
  let told = $state(wasTold())

  const line = $derived(verse.lines[index]!)
  const words = $derived(line.printed.split(/\s+/).filter(Boolean))
  const isLast = $derived(index === verse.lines.length - 1)
  const next = $derived(verseAfter(verse))
  const recorded = $derived(recordedVerse(verse.id))
  /** The verse with only this line, if it can be heard. */
  const sound = $derived.by(() => {
    const lines = recorded?.lines.filter((each) => each.line === index) ?? []
    return recorded && lines.length > 0 ? { ...recorded, lines } : undefined
  })
  const outcome = $derived.by(() => {
    if (!result) return ''
    const { fix, syllables } = result
    if (fix > 0) {
      const count = fix === 1 ? t('1 syllable to fix.') : t`${fix} syllables to fix.`
      return before !== undefined && before > fix ? t`Better than last time. ${count}` : count
    }
    return syllables.every(({ verdict }) => verdict === 'good') ? t('Well chanted. Every syllable sounded right.') : t('Well chanted. Nothing to fix was heard.')
  })

  function wasTold(): boolean {
    try {
      return localStorage.getItem(TOLD) !== null
    } catch {
      return false
    }
  }

  const recorder = new Recorder()
  recorder.onEnd = () => void finish()

  onMount(() => {
    void ear.open()
    return () => {
      recorder.cancel()
      ear.leave()
      if (player.item?.verse.id === verse.id) player.stop()
      URL.revokeObjectURL(playback)
    }
  })

  function forget() {
    URL.revokeObjectURL(playback)
    playback = ''
    result = undefined
    message = ''
  }

  function go(to: number) {
    player.stop()
    forget()
    before = undefined
    index = to
  }

  function hear(word = 0) {
    if (!sound) return
    session.playHere([sound], 0, session.preferences.lesson.speed)
    if (word > 0) player.playFrom(index, word)
  }

  async function start() {
    player.stop()
    message = ''
    phase = 'starting'
    try {
      // Nothing may be awaited before this, or iPhones refuse the microphone.
      await recorder.start((level) => (loudness = level))
      before = result?.fix
      forget()
      phase = 'recording'
    } catch (error) {
      phase = 'idle'
      if (!(error instanceof RecorderError && error.code === 'cancelled')) message = explain(error)
    }
  }

  const explain = (error: unknown) => (error instanceof RecorderError ? t(error.message) : t('The recording did not work. Reload the page and try again.'))

  async function finish() {
    if (phase !== 'recording') return
    phase = 'checking'
    loudness = 0
    try {
      const pcm = await recorder.stop().catch((error: unknown) => void (message = explain(error)))
      if (!pcm) return
      const take = checkTake(pcm)
      if (!take.ok) return void (message = t(TAKE[take.reason]))
      const { printed } = line
      playback = URL.createObjectURL(new Blob([toWav(pcm, SAMPLE_RATE)], { type: 'audio/wav' }))
      const output = await ear.listen(padSilence(pcm)).catch(() => undefined)
      if (!output) {
        ear.trouble = LISTENING.listen
        ear.stop()
        return
      }
      const scored = scoreLine(printed, output, ear.vocab)
      if (scored.status === 'no-match') {
        message = t('That did not sound like this line, so nothing is marked. Chant the whole line once more.')
        return
      }
      const syllables = shownSyllables(printed, scored)
      result = { syllables, extras: scored.extras.map(({ heard }) => heard), fix: syllables.filter(({ verdict }) => verdict === 'practise').length }
      told = true
      try {
        localStorage.setItem(TOLD, '1')
      } catch {
        // It will be said again next time.
      }
    } finally {
      phase = 'idle'
    }
  }
</script>

<p class="back"><a href="#/practise/{verse.id}">{titleOf(verse)}</a></p>
<h1>Check my chanting</h1>
{#if verse.lines.length > 1}<p class="quiet">Line {index + 1} of {verse.lines.length}</p>{/if}

<div class="verse" data-testid="check-line">
  <SanskritLine {line} view="easy" metre={verse.metre} end={dandaAfter(verse, index)} />
</div>

<div class="row">
  {#if sound}
    <button type="button" class="progress-button" disabled={phase === 'recording' || phase === 'starting'} onclick={() => hear()}>Hear this line</button>
  {:else if !recorded && couldBeMade(verse.id)}
    <button type="button" class="progress-button" disabled={phase !== 'idle'} onclick={() => offerVoice(verse.id)}>Hear this verse</button>
  {/if}
</div>
{#if sound && player.item?.verse.id === verse.id}
  {#if player.loading && player.state === 'playing'}<p role="status">Getting the chanting…</p>{/if}
  {#if player.state === 'failed'}<p role="status">The sound could not be loaded. Check your connection.</p>{/if}
{/if}

{#if !told}
  <p class="quiet">Chant one line, and the app marks each syllable. It can be wrong, so trust your teacher and your own ear over it. Your voice stays on this device.</p>
{/if}

{#if ear.state !== 'ready'}
  <Ready />
{:else}
  <div class="row">
    {#if phase === 'recording'}
      <button type="button" class="progress-button main big" onclick={finish}>Stop and check</button>
      <meter min="0" max="0.2" value={Math.min(0.2, loudness)} aria-label="Loudness"></meter>
    {:else}
      <button type="button" class={['progress-button big', { main: result?.fix !== 0 }]} disabled={phase !== 'idle'} onclick={start}>
        {phase === 'checking' ? 'Checking…' : phase === 'starting' ? 'Opening the microphone…' : result ? 'Chant it again' : 'Chant this line'}
      </button>
    {/if}
  </div>
{/if}

<p class="message" role="status">{phase === 'recording' ? t('Listening. Chant the line at your usual speed.') : phase === 'idle' ? message || outcome : ''}</p>

{#if phase === 'idle'}
  {#if result}
    <Result syllables={result.syllables} extras={result.extras} {words} hear={sound && hear} />
  {/if}
  {#if playback}
    <p class="own"><span id="own">Your chanting</span> <audio controls src={playback} aria-labelledby="own"></audio></p>
  {/if}
{/if}

<div class="row">
  {#if index > 0}<button type="button" class="progress-button" disabled={phase !== 'idle'} onclick={() => go(index - 1)}>Previous line</button>{/if}
  {#if !isLast}
    <button type="button" class={['progress-button', { main: result?.fix === 0 }]} disabled={phase !== 'idle'} onclick={() => go(index + 1)}>Next line</button>
  {:else if next}
    <a class={['progress-button', { main: result?.fix === 0 }]} href="#/practise/{next.id}/check">Next: {titleOf(next)}</a>
  {/if}
</div>
{#if sound}<SoundNote item={sound} />{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .quiet { color: var(--muted); }
  .verse { --line-size: 1.7rem; margin: 1.25rem 0; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; margin: 1rem 0; }
  .row:empty { display: none; }
  .big { flex: 0 1 18rem; min-height: 3.5rem; border-radius: 1.75rem; font-size: 1.1rem; }
  .message { min-height: 1.55em; margin: 0.75rem 0 0; font-weight: 600; }
  .own { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
  meter { width: min(100%, 12rem); }
  audio { width: min(100%, 22rem); height: 2.75rem; }
</style>
