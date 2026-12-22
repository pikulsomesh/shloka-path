<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { thisDevice } from '../lib/this-device.svelte.ts'
  import { findVerse } from '../lib/text'
  import Choice from '../lib/Choice.svelte'
  import { checkTake, padSilence, SAMPLE_RATE, toWav, type TakeProblem } from './audio.ts'
  import { Listener } from './listen.ts'
  import { modelFiles } from './model-files.ts'
  import { Recorder } from './recorder.ts'
  import { scoreLine, SETTINGS } from './score.ts'
  import { diedWhileStarting, fitOf, forgetDeath, markStart } from './fit.ts'
  import { isolate, leaveIsolation } from '../lib/isolation.ts'
  import { canMeasure, forgetSpeed, keepSingle, knownSpeed, measureSpeed, time, type Speed } from './speed.ts'
  import { deleteAllTakes, readTake, saveTake } from './takes.ts'
  import { buildTasks, LIMITS, summarise, type TakeResult, type TrialSet } from './trial.ts'

  const STORE = 'shloka-path-speech-trial'
  const tasks = buildTasks(Array.from({ length: 10 }, (_, i) => findVerse(`vsn-names-${i + 1}`)!.verse))
  const problems: Record<TakeProblem, string> = {
    'too-short': 'That was too short to check. Record the whole line.',
    'too-long': 'That was longer than 30 seconds. Record one line at a time.',
    silent: 'No voice was heard. Hold the phone closer and record again.',
    damaged: 'That sound could not be read. Record it again.',
  }

  interface Saved {
    takes: Record<string, TakeResult>
    keep: boolean
  }
  function readSaved(): Saved {
    try {
      return { takes: {}, keep: false, ...JSON.parse(localStorage.getItem(STORE) ?? '{}') }
    } catch {
      return { takes: {}, keep: false }
    }
  }

  const saved = readSaved()
  let takes = $state(saved.takes)
  let keep = $state(saved.keep)
  let set = $state<TrialSet>('good')
  let index = $state(firstOpen('good', saved.takes))
  let model = $state<'none' | 'saved' | 'loading' | 'measuring' | 'ready'>('none')
  let speed = $state<Speed | undefined>(knownSpeed())
  let step = $state('')
  let progress = $state(0)
  let phase = $state<'idle' | 'starting' | 'recording' | 'scoring'>('idle')
  let loudness = $state(0)
  let message = $state('')
  let playback = $state('')
  let confirming = $state(false)

  // Chrome says roughly how much memory a device has. Others say nothing.
  const memory = (navigator as { deviceMemory?: number }).deviceMemory
  const here = $derived(thisDevice.now)
  let died = $state(diedWhileStarting())
  const fit = $derived(fitOf(here, memory, died))

  const listener = new Listener()
  const recorder = new Recorder()
  const inSet = $derived(tasks.filter((task) => task.set === set))
  const task = $derived(inSet[index]!)
  const take = $derived(takes[task.id])
  const done = $derived(inSet.filter((t) => takes[t.id]).length)
  const summary = $derived(summarise(Object.values(takes)))
  const work = $derived(take ? take.result.syllables.filter((s) => s.verdict === 'practise').slice(0, 3) : [])
  const share = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 1000) / 10}%` : 'none yet')
  const limits = $derived([
    {
      what: 'Correct syllables marked wrong',
      limit: 'at most 5%',
      now: share(summary.right.practise, summary.right.total),
      ok: summary.right.practise <= summary.right.total * LIMITS.wronglyMarked,
    },
    {
      what: 'Mistakes caught or marked unclear',
      limit: 'at least 70%',
      now: share(summary.mistakes.practise + summary.mistakes.unclear, summary.mistakes.total),
      ok: summary.mistakes.practise + summary.mistakes.unclear >= summary.mistakes.total * LIMITS.caught,
    },
    { what: 'Slowest score', limit: 'about 5 seconds', now: `${summary.slowest.toFixed(1)} s`, ok: summary.slowest <= LIMITS.seconds },
  ])

  function firstOpen(which: TrialSet, list: Record<string, TakeResult>): number {
    return Math.max(0, tasks.filter((t) => t.set === which).findIndex((t) => !list[t.id]))
  }

  $effect(() => {
    const text = JSON.stringify({ takes, keep })
    try {
      localStorage.setItem(STORE, text)
    } catch {
      message = 'Your results could not be kept on this device. Save the results file before you close the page.'
    }
  })

  onMount(async () => {
    if ((await Listener.isSaved()) && model === 'none') model = 'saved'
    if (fit.threads === 'measure') await isolate(() => model === 'loading' || model === 'measuring' || model === 'ready')
  })
  onDestroy(() => {
    recorder.cancel()
    listener.close()
    URL.revokeObjectURL(playback)
    leaveIsolation()
  })

  const explain = (error: unknown) => (message = error instanceof Error ? error.message : String(error))

  async function loadModel() {
    message = ''
    model = 'loading'
    const finished = markStart()
    try {
      const load = () => listener.load((fraction) => (progress = fraction), speed?.threads)
      await load()
      if (!speed) {
        model = 'measuring'
        const single = await time(listener)
        if (fit.threads === 'one' || !listener.saved || !canMeasure()) speed = keepSingle(single)
        else {
          listener.close()
          speed = await measureSpeed(single, (done, total) => (step = `Test ${done + 1} of ${total}`))
          model = 'loading'
          await load()
        }
      }
      model = 'ready'
      if (!listener.saved) message = 'The listening model works, but this device could not keep it. It will download again next time.'
    } catch (error) {
      model = (await Listener.isSaved()) ? 'saved' : 'none'
      explain(error)
    } finally {
      finished()
    }
  }

  function tryAnyway() {
    forgetDeath()
    died = false
  }

  let copied = $state(false)

  async function copySpeed() {
    const times = speed!.tried.map(({ threads, ms }) => `${threads} threads: ${ms} ms`).join(', ')
    const text = `Speech speed, 8 seconds of sound. ${times}. Cores: ${navigator.hardwareConcurrency}. Memory: ${memory ?? 'unknown'} GB. ${navigator.userAgent}`
    try {
      await navigator.clipboard.writeText(text)
      copied = true
    } catch {
      message = text
    }
  }

  async function measureAgain() {
    copied = false
    listener.close()
    forgetSpeed()
    speed = undefined
    await loadModel()
  }

  function clearPlayback() {
    URL.revokeObjectURL(playback)
    playback = ''
  }

  function go(to: number) {
    index = to
    message = ''
    clearPlayback()
  }

  recorder.onEnd = (reason) => {
    if (reason === 'limit') message = 'The recording stopped at 30 seconds.'
    void stop()
  }

  async function start() {
    message = ''
    phase = 'starting'
    try {
      // Nothing may be awaited before this, or iPhones refuse the microphone.
      await recorder.start((level) => (loudness = level))
      clearPlayback()
      phase = 'recording'
    } catch (error) {
      phase = 'idle'
      explain(error)
    }
  }

  async function stop() {
    if (phase !== 'recording') return
    phase = 'scoring'
    try {
      await score(await recorder.stop())
    } catch (error) {
      explain(error)
    } finally {
      phase = 'idle'
      loudness = 0
    }
  }

  async function chooseFile(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    message = ''
    phase = 'scoring'
    try {
      const context = new OfflineAudioContext(1, 1, SAMPLE_RATE)
      const sound = await context.decodeAudioData(await file.arrayBuffer()).catch(() => {
        throw new Error('This file could not be read as sound. Try a WAV or M4A file.')
      })
      clearPlayback()
      await score(sound.getChannelData(0))
    } catch (error) {
      explain(error)
    } finally {
      phase = 'idle'
      input.value = ''
    }
  }

  async function score(pcm: Float32Array) {
    const { id, printed, slips } = task
    const check = checkTake(pcm)
    if (!check.ok) throw new Error(problems[check.reason])
    if (check.warnings.length) message = 'The sound was too loud in places. Hold the phone a little further away.'
    playback = URL.createObjectURL(new Blob([toWav(pcm)], { type: 'audio/wav' }))
    const began = performance.now()
    const { output } = await listener.listen(padSilence(pcm))
    const result = scoreLine(printed, output, listener.vocab)
    const ms = Math.round(performance.now() - began)
    takes[id] = { result, slips: [...slips], seconds: pcm.length / SAMPLE_RATE, ms, at: new Date().toISOString() }
    if (keep) await saveTake(id, pcm)
  }

  function toggleSlip(n: number) {
    const slips = take!.slips
    takes[task.id]!.slips = slips.includes(n) ? slips.filter((other) => other !== n) : [...slips, n].sort((a, b) => a - b)
  }

  async function changeKeep() {
    // Turning this off means the recordings should go.
    if (!keep) await deleteAllTakes().catch(explain)
  }

  async function saveFile() {
    const sounds: Record<string, string> = {}
    try {
      if (keep) {
        for (const id of Object.keys(takes)) {
          const pcm = await readTake(id)
          if (pcm) sounds[id] = await asText(toWav(pcm))
        }
      }
      const file = { made: new Date().toISOString(), app: __COMMIT__, model: modelFiles.revision, browser: navigator.userAgent, device: here, memory, cores: navigator.hardwareConcurrency, isolated: crossOriginIsolated, speed, settings: SETTINGS, summary, takes, sounds }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }))
      link.download = `speech-trial-${file.made.slice(0, 10)}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    } catch (error) {
      explain(error)
    }
  }

  const asText = (bytes: Uint8Array<ArrayBuffer>) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }))
    })

  async function deleteEverything() {
    confirming = false
    takes = {}
    clearPlayback()
    try {
      await deleteAllTakes()
      await Listener.forget()
      forgetSpeed()
      tryAnyway()
      if (model === 'saved') model = 'none'
      message = 'Results, recordings and the saved listening model are deleted from this device.'
    } catch (error) {
      explain(error)
    }
  }
</script>

<h1>Speech checking trial</h1>
<p>
  This page finds out whether the app can judge chanting well enough. It is not linked from the app. Its scores are not proven
  yet, so do not learn from them.
</p>
<p>Your voice stays on this device. Each recording is dropped after scoring unless you choose to keep it.</p>

{#if model !== 'ready'}
  <section>
    <h2>Get the listening model</h2>
    {#if model === 'loading'}
      <progress max="1" value={progress} aria-label="Getting the model ready"></progress>
      <p>{Math.round(progress * 100)}%. Keep this page open.</p>
    {:else if model === 'measuring'}
      <p>Finding the fastest way to run it on this device. This is needed once and can take a minute. {step}</p>
    {:else if fit.level === 'no'}
      <p><strong>Not on this device.</strong> {fit.advice}</p>
      {#if died}<button onclick={tryAnyway}>Try again anyway</button>{/if}
    {:else if model === 'saved'}
      <p>The model is already on this device.</p>
      <button class="main" onclick={loadModel}>Start the model</button>
    {:else}
      <p>It is a download of about 200 MB, needed once. Use Wi-Fi.</p>
      {#if fit.advice}<p>{fit.advice}</p>{/if}
      <button class="main" onclick={loadModel}>Download the model</button>
    {/if}
  </section>
{/if}

<section>
  <fieldset class="plain" disabled={phase !== 'idle'}>
    <Choice
      label="Which set"
      hideLabel
      bind:value={() => set, (next) => { set = next; go(firstOpen(next, takes)) }}
      options={[{ value: 'good', label: 'Say it well' }, { value: 'mistakes', label: 'With a mistake' }]}
    />
  </fieldset>
  <p class="quiet">Verse {task.verse}, {task.half === 1 ? 'first' : 'second'} half. {done} of {inSet.length} recorded in this set.</p>

  <p class="line" lang="sa-Latn">{task.before}{#if task.change}<mark>{task.change.said}</mark>{/if}{task.after}</p>
  {#if task.change}
    <p>Say <b lang="sa-Latn">{task.change.said}</b> on purpose. The right word is <span lang="sa-Latn">{task.change.printed}</span>.</p>
  {:else}
    <p>Chant this line as well as you can, at your usual speed.</p>
  {/if}

  <div class="row">
    {#if phase === 'recording'}
      <button class="main" onclick={stop}>Stop and score</button>
      <meter min="0" max="0.2" value={Math.min(0.2, loudness)} aria-label="Loudness"></meter>
    {:else}
      <button class="main" disabled={model !== 'ready' || phase !== 'idle'} onclick={start}>
        {phase === 'scoring' ? 'Scoring…' : phase === 'starting' ? 'Opening the microphone…' : take ? 'Record again' : 'Record'}
      </button>
    {/if}
    <button disabled={phase !== 'idle' || index === 0} onclick={() => go(index - 1)}>Previous line</button>
    <button disabled={phase !== 'idle' || index === inSet.length - 1} onclick={() => go(index + 1)}>Next line</button>
  </div>
  <p class="message" role="status">{message}</p>

  {#if take && phase === 'idle'}
    {#if take.result.status === 'no-match'}
      <p>This recording could not be lined up with the text, so nothing was judged. Record it again if you said the line.</p>
    {/if}
    <ol class="syllables" lang="sa-Latn">
      {#each take.result.syllables as syllable, n (n)}
        <li>
          <button
            data-verdict={syllable.verdict}
            aria-pressed={take.slips.includes(n)}
            aria-label="{syllable.text}, {syllable.verdict}{take.slips.includes(n) ? ', said wrongly' : ''}"
            onclick={() => toggleSlip(n)}
          >
            {syllable.text}
            <small>{syllable.verdict === 'good' ? '✓' : syllable.verdict === 'unclear' ? '?' : '✗'}</small>
          </button>
        </li>
      {/each}
    </ol>
    <p class="quiet">
      ✓ good, ? unclear, ✗ practise. Outlined syllables are the ones you said wrongly. If that is not what you said, tap a syllable
      to change it.
    </p>
    {#if work.length}
      <ul>
        {#each work as syllable, n (n)}
          <li>
            <b lang="sa-Latn">{syllable.text}</b>
            {#if syllable.heard}sounded like <b lang="sa-Latn">{syllable.heard}</b>{:else}was not heard{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if take.result.extras.length}
      <p>Also heard: <span lang="sa-Latn">{take.result.extras.map((extra) => extra.heard).join(', ')}</span></p>
    {/if}
    {#if playback}
      <audio controls src={playback} aria-label="Your recording"></audio>
    {/if}
    <p class="quiet">Scored in {(take.ms / 1000).toFixed(1)} s.</p>
  {/if}

  <details>
    <summary>Use a sound file instead</summary>
    <label>One line of chanting <input type="file" accept="audio/*" disabled={model !== 'ready' || phase !== 'idle'} onchange={chooseFile} /></label>
  </details>
</section>

{#if speed}
  <section>
    <h2>Speed on this device</h2>
    <p>Time to work through 8 seconds of chanting, which is about one line. {speed.tried.length > 1 ? 'The fastest setting is in use.' : ''}</p>
    <table class="speed">
      <thead><tr><th>Processor threads</th><th>Time</th></tr></thead>
      <tbody>
        {#each speed.tried as { threads, ms } (threads)}
          <tr><th scope="row">{threads}</th><td>{(ms / 1000).toFixed(2)} s{threads === speed.threads ? ', in use' : ''}</td></tr>
        {/each}
      </tbody>
    </table>
    <div class="row">
      <button disabled={model !== 'ready' || phase !== 'idle'} onclick={measureAgain}>Measure again</button>
      <button onclick={copySpeed}>{copied ? 'Copied' : 'Copy the timings'}</button>
    </div>
  </section>
{/if}

<section>
  <h2>Results so far</h2>
  <p>{summary.takes} of {tasks.length} lines recorded.</p>
  {#if summary.takes}
    <table>
      <thead><tr><th>Measure</th><th>Limit</th><th>Now</th></tr></thead>
      <tbody>
        {#each limits as { what, limit, now, ok } (what)}
          <tr><th scope="row">{what}</th><td>{limit}</td><td data-ok={ok}>{now}</td></tr>
        {/each}
        <tr><th scope="row">Correct syllables marked unclear</th><td>no limit set</td><td>{share(summary.right.unclear, summary.right.total)}</td></tr>
        <tr><th scope="row">Mistakes named, not just unclear</th><td>no limit set</td><td>{share(summary.mistakes.practise, summary.mistakes.total)}</td></tr>
      </tbody>
    </table>
    {#if summary.takes < tasks.length}<p class="quiet">These numbers only count once every line is recorded.</p>{/if}
  {/if}
  <label class="keep">
    <input type="checkbox" bind:checked={keep} onchange={changeKeep} />
    <span>Keep my recordings on this device and put them in the results file</span>
  </label>
  <p class="quiet">Only lines recorded while this is ticked are kept. Unticking it deletes them.</p>
  <div class="row">
    <button class="main" disabled={!summary.takes} onclick={saveFile}>Save the results file</button>
    {#if confirming}
      <button onclick={deleteEverything}>Yes, delete everything</button>
      <button onclick={() => (confirming = false)}>Cancel</button>
    {:else}
      <button onclick={() => (confirming = true)}>Delete everything</button>
    {/if}
  </div>
</section>

<p class="quiet">
  Speech recognition by Su-śrotā (Prof. Prathosh A P). Browser version by gnumanth. Parts of the model loading code are adapted
  from Vākya by Charan Nampally.
</p>

<style>
  section { margin-top: 2rem; }
  h2 { margin-top: 0; }
  .plain { border: 0; margin: 0; padding: 0; min-width: 0; }
  .quiet { color: var(--muted); }
  .line { font: 1.6rem/1.5 var(--verse); margin: 1rem 0 0.5rem; }
  mark { background: var(--accent-wash); color: var(--accent); border-radius: 0.2rem; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin: 1rem 0; }
  button { min-height: 2.75rem; padding: 0 1rem; border: 1px solid var(--line); border-radius: 0.6rem; background: var(--raised); cursor: pointer; }
  button:disabled { opacity: 0.55; cursor: default; }
  .main { background: var(--accent); border-color: var(--accent); color: var(--paper); font-weight: 600; }
  .message:empty { display: none; }
  meter, progress { width: min(100%, 16rem); }
  .syllables { display: flex; flex-wrap: wrap; gap: 0.4rem; list-style: none; margin: 1rem 0; padding: 0; }
  .syllables button { min-width: 2.75rem; padding: 0.3rem 0.6rem; font: 1.2rem/1.2 var(--verse); border-width: 2px; }
  .syllables small { display: block; font: 0.85rem/1.2 var(--ui); color: var(--muted); }
  .syllables [data-verdict='practise'] { background: var(--accent-wash); }
  .syllables [data-verdict='practise'] small { color: var(--accent); font-weight: 700; }
  .syllables [data-verdict='unclear'] { border-style: dashed; }
  .syllables [aria-pressed='true'] { outline: 2px solid var(--ink); outline-offset: 1px; }
  audio { width: min(100%, 24rem); }
  details { margin-top: 1rem; }
  summary { min-height: 2.75rem; line-height: 2.75rem; cursor: pointer; }
  input[type='file'] { display: block; max-width: 100%; margin-top: 0.5rem; }
  table { border-collapse: collapse; width: 100%; max-width: 40rem; }
  th, td { text-align: left; padding: 0.5rem 0.75rem 0.5rem 0; border-bottom: 1px solid var(--line); font-weight: 400; vertical-align: top; }
  thead th { color: var(--muted); }
  td[data-ok='true']::after { content: ' ✓'; }
  td[data-ok='false']::after { content: ' ✗'; }
  .speed { margin-bottom: 1rem; }
  .keep { display: flex; gap: 0.6rem; align-items: baseline; margin-top: 1rem; }
</style>
