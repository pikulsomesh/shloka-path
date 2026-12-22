<script lang="ts">
  import '../progress/buttons.css'
  import type { Verse } from '../../content/types'
  import { Recorder, RecorderError } from '../coach/recorder'
  import { dandaAfter } from '../lib/metre'
  import { verseTitle, type Text } from '../lib/text'
  import { playerSession } from '../player/session.svelte'
  import { recordedVerse } from '../player/source'
  import { SAMPLE_RATE } from '../player/sound'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { VoiceError } from './store'
  import { voices } from './voices.svelte'
  import WhoseVoice from './WhoseVoice.svelte'
  import { t } from '../lib/labels'

  let { verse, text }: { verse: Verse; text: Text } = $props()

  /** Long enough for the slowest chanting of four long lines. */
  const LONGEST = 180

  const session = playerSession()
  const { player } = session
  const title = $derived(verseTitle(verse, text.sections.find(({ verses }) => verses.includes(verse))!))
  const next = $derived(text.verses[text.verses.indexOf(verse) + 1])

  let id = $state('')
  let name = $state('')
  let phase = $state<'idle' | 'starting' | 'recording' | 'saving'>('idle')
  let line = $state(0)
  let message = $state('')
  let taps: number[] = []

  const take = $derived(id ? voices.take(id, verse.id) : undefined)
  const item = $derived(id && id === voices.chosen && take ? recordedVerse(verse.id) : undefined)
  const playing = $derived(player.state === 'playing' && player.item?.verse.id === verse.id)

  const recorder = new Recorder(SAMPLE_RATE, LONGEST)
  recorder.onEnd = (reason) => {
    // stop() then says what happened, or returns the sound if only the time ran out.
    if (reason === 'limit' && line < verse.lines.length - 1) {
      phase = 'idle'
      message = t('The recording became too long, so it was not kept. Tap “Next line” each time you begin a new line.')
    } else void finish()
  }
  $effect(() => () => recorder.cancel())

  const explain = (error: unknown) =>
    error instanceof RecorderError ? t(error.message) : error instanceof VoiceError ? error.message : t('The recording did not work. Reload the page and try again.')

  async function start() {
    player.stop()
    message = ''
    line = 0
    taps = []
    phase = 'starting'
    try {
      // Nothing may come before this in the tap, or iPhones refuse the microphone.
      await recorder.start()
      phase = 'recording'
    } catch (error) {
      phase = 'idle'
      if (!(error instanceof RecorderError && error.code === 'cancelled')) message = explain(error)
    }
  }

  function step() {
    if (line === verse.lines.length - 1) return void finish()
    taps.push(recorder.seconds)
    line++
  }

  async function finish() {
    phase = 'saving'
    try {
      const samples = await recorder.stop()
      if (!id) {
        const voice = await voices.add(name)
        id = voice.id
        name = ''
      }
      const unclear = await voices.save(id, [{ verse: verse.id, samples, taps }])
      if (unclear.length) message = t('One of the lines could not be heard, so nothing was saved. Tap “Next line” just as you begin each new line, and try again.')
      else {
        voices.choose(id)
        message = t('Saved on this device.')
      }
    } catch (error) {
      message = explain(error)
    }
    phase = 'idle'
  }

  function cancel() {
    recorder.cancel()
    phase = 'idle'
  }

  function forget() {
    player.stop()
    voices.forget(id, verse.id).then(
      () => (message = t('Deleted.')),
      (error) => (message = explain(error)),
    )
  }
</script>

<p class="back"><a href="#/verse/{verse.id}">{title}</a></p>
<h1>Record this verse</h1>
<p>Chant it yourself, or ask a parent or teacher. The app then plays that voice for this verse. Ask before you record someone else.</p>

<WhoseVoice bind:id bind:name disabled={phase !== 'idle'} />

<div class="verse">
  {#each verse.lines as each, i (i)}
    <div class={{ now: phase === 'recording' && i === line }}>
      <SanskritLine line={each} view="easy" metre={verse.metre} end={dandaAfter(verse, i) || undefined} />
    </div>
  {/each}
</div>

<div class="actions">
  {#if phase === 'recording'}
    <button type="button" class="big filled" onclick={step}>{line < verse.lines.length - 1 ? 'Next line' : 'Finish'}</button>
    <button type="button" class="progress-button" onclick={cancel}>Cancel</button>
  {:else}
    <button type="button" class="big filled" onclick={start} disabled={phase !== 'idle'}>
      {phase === 'starting' ? 'Opening the microphone…' : phase === 'saving' ? 'Saving…' : take ? 'Record it again' : 'Record'}
    </button>
  {/if}
</div>
<p class="message" role="status">
  {#if phase === 'recording'}Recording line {line + 1} of {verse.lines.length}. {line < verse.lines.length - 1 ? 'Tap “Next line” just as you begin the next one.' : 'Tap “Finish” at the end.'}{:else}{message}{/if}
</p>

{#if phase === 'idle'}
  {#if take}
    <div class="actions">
      {#if item}
        <button type="button" class="progress-button" onclick={() => (playing ? player.stop() : session.startLesson(item))}>{playing ? 'Stop' : 'Hear it'}</button>
      {/if}
      <button type="button" class="progress-button" onclick={forget}>Delete this recording</button>
      {#if next}<a class="progress-button" href="#/voice/{next.id}">Record the next verse</a>{/if}
    </div>
  {/if}
  <ul>
    <li><a href="#/voice/{verse.id}/file">Use one long recording instead</a></li>
    <li><a href="#/voice">Your voices</a></li>
  </ul>
{/if}

<style>
  .back { margin: 0; }
  .verse { --line-size: 1.6rem; margin: 1.25rem 0; }
  .verse div { margin: 0 -0.75rem; padding: 0.25rem 0.5rem 0.25rem 0.75rem; }
  .verse .now { background: var(--raised); box-shadow: inset 4px 0 var(--accent); }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin: 1rem 0; }
  .big { flex: 1 1 12rem; max-width: 24rem; min-height: 4rem; font-size: 1.15rem; }
  .actions a { text-decoration: none; }
  .message { min-height: 1.55em; font-weight: 600; }
  ul { margin: 1.5rem 0 0; padding: 0; list-style: none; }
  li a { display: inline-flex; align-items: center; min-height: 2.75rem; }
</style>
