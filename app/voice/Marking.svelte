<script lang="ts">
  import '../progress/buttons.css'
  import type { Verse } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { verseTitle, type Text } from '../lib/text'
  import { sharedPlayer } from '../player/player.svelte'
  import { SAMPLE_RATE } from '../player/sound'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { cutVerses } from './shape'
  import { VoiceError } from './store'
  import { voices } from './voices.svelte'
  import WhoseVoice from './WhoseVoice.svelte'
  import { t } from '../lib/labels'

  /** The recording begins with this verse. The rest of the text follows in order. */
  let { verse, text }: { verse: Verse; text: Text } = $props()

  /** The whole file has to be opened at once to be cut, and a phone has no memory for more. */
  const LONGEST_MINUTES = 30

  const verses = $derived(text.verses.slice(text.verses.indexOf(verse)))
  const lines = $derived(verses.flatMap((verse) => verse.lines.map((_, line) => ({ verse, line }))))
  const titleOf = (verse: Verse) => verseTitle(verse, text.sections.find(({ verses }) => verses.includes(verse))!)

  let id = $state('')
  let name = $state('')
  let file = $state.raw<File>()
  let url = $state('')
  let audio = $state<HTMLAudioElement>()
  /** The time at which each line began. */
  let marks = $state.raw<number[]>([])
  let busy = $state(false)
  let message = $state('')
  let saved = $state(false)

  const now = $derived(lines[marks.length - 1])
  const next = $derived(lines[marks.length])
  const shown = $derived((now ?? next)!.verse)

  $effect(() => () => URL.revokeObjectURL(url))

  function choose(event: Event & { currentTarget: HTMLInputElement }) {
    const chosen = event.currentTarget.files?.[0]
    if (!chosen) return
    sharedPlayer().stop()
    URL.revokeObjectURL(url)
    file = chosen
    url = URL.createObjectURL(chosen)
    marks = []
    message = ''
    saved = false
  }

  function checkLength() {
    if (audio && audio.duration > LONGEST_MINUTES * 60) {
      file = undefined
      message = t`This recording is longer than ${LONGEST_MINUTES} minutes. Cut it into shorter parts first, for example in your phone’s recorder app.`
    }
  }

  function mark() {
    const time = audio!.currentTime
    // Going back in the recording and tapping again replaces the marks from there on.
    marks = [...marks.filter((mark) => mark < time - 0.3), time]
    if (audio!.paused) void audio!.play()
  }

  function takeBack() {
    const last = marks.at(-1)
    if (last === undefined) return
    marks = marks.slice(0, -1)
    audio!.currentTime = Math.max(0, last - 3)
  }

  async function save() {
    audio!.pause()
    busy = true
    message = t('Cutting the recording into verses…')
    try {
      const end = audio!.currentTime
      const times = end > marks.at(-1)! + 0.3 ? [...marks, end] : marks
      const sound = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await file!.arrayBuffer())
      const cut = cutVerses(sound.getChannelData(0), times, verses.map(({ lines }) => lines.length))
      if (cut.length === 0) {
        message = t('No verse is complete yet. Mark the start of each line, and let the last line end before you save.')
        return
      }
      if (!id) id = (await voices.add(name)).id
      const unclear = await voices.save(id, cut.map((part, i) => ({ verse: verses[i]!.id, ...part })))
      const count = cut.length - unclear.length
      if (count) voices.choose(id)
      saved = count > 0
      message = count === 1 ? t('1 verse was saved on this device.') : t`${count} verses were saved on this device.`
      if (unclear.length) message += ' ' + t`These had a line with no sound in it: ${unclear.map((id) => titleOf(verses.find((verse) => verse.id === id)!)).join(', ')}.`
    } catch (error) {
      message = error instanceof VoiceError ? error.message : t('This recording could not be opened. Try a shorter one, or an MP3, M4A or WAV file.')
    } finally {
      busy = false
    }
  }
</script>

<p class="back"><a href="#/voice/{verse.id}">Record this verse</a></p>
<h1>Use a long recording</h1>
<p>
  Choose a recording that begins with {titleOf(verse)}. Listen to it here and tap at the start of each line. The recording stays on this
  device.
</p>

<WhoseVoice bind:id bind:name disabled={busy} />

<label class="progress-button file">
  {file ? 'Choose another recording' : 'Choose a recording'}
  <input type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.opus,.aac,.flac" onchange={choose} disabled={busy} />
</label>

{#if file}
  <!-- svelte-ignore a11y_media_has_caption -->
  <audio bind:this={audio} src={url} controls onloadedmetadata={checkLength} onerror={() => (message = t('This recording cannot be played here. Try an MP3, M4A or WAV file.'))}></audio>
  <h2>{titleOf(shown)}</h2>
  <div class="verse">
    {#each shown.lines as each, i (i)}
      <div class={{ now: now?.line === i }}>
        <SanskritLine line={each} view="easy" metre={shown.metre} end={dandaAfter(shown, i) || undefined} />
      </div>
    {/each}
    {#if next && next.verse !== shown}
      <div class="next">
        <p>Then {titleOf(next.verse)}</p>
        <SanskritLine line={next.verse.lines[0]!} view="easy" metre={next.verse.metre} />
      </div>
    {/if}
  </div>
  <button type="button" class="big filled" onclick={mark} disabled={busy || !next}>
    {#if !next}Every line is marked{:else}{next.line ? `Line ${next.line + 1}` : titleOf(next.verse)} starts now{/if}
  </button>
  <div class="actions">
    <button type="button" class="progress-button" onclick={takeBack} disabled={busy || !marks.length}>Take back the last tap</button>
    <button type="button" class="progress-button" onclick={save} disabled={busy || !marks.length}>Stop here and save</button>
  </div>
{/if}
<p class="message" role="status">{message}</p>
{#if saved}<p><a class="go" href="#/listen/{verse.id}">Hear it in Listen</a></p>{/if}
<p><a class="go" href="#/voice">Your voices</a></p>

<style>
  .back { margin: 0; }
  .file { cursor: pointer; }
  .file input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  .file:focus-within { outline: 3px solid var(--accent); outline-offset: 2px; }
  audio { display: block; width: 100%; margin: 1.25rem 0; }
  .verse { --line-size: 1.6rem; margin: 0.75rem 0 1.25rem; }
  .verse div { margin: 0 -0.75rem; padding: 0.25rem 0.5rem 0.25rem 0.75rem; }
  .verse .now { background: var(--raised); box-shadow: inset 4px 0 var(--accent); }
  .next p { margin: 0.75rem 0 0; color: var(--muted); }
  .big { width: 100%; max-width: 24rem; min-height: 5rem; font-size: 1.15rem; }
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1rem 0; }
  .message { min-height: 1.55em; font-weight: 600; }
</style>
