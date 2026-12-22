<script lang="ts">
  import { onMount } from 'svelte'
  import { keepScreenOn } from '../ekadashi/wake-lock'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { names } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource } from '../meanings/sources'
  import '../progress/buttons.css'
  import { LAST, offeringLine, type OfferingFile } from './forms'
  import { offering } from './place.svelte'

  let { file }: { file: OfferingFile } = $props()

  const now = $derived(offering.place.now)
  const name = $derived(names[now - 1]!)

  let done = $state(false)
  let paused = $state(false)
  let hidden = $state(document.hidden)
  /** A touch has been counted already when the browser reports its click. */
  let touched = false

  async function next() {
    if (await offering.next()) done = true
  }

  // Counts as the finger lands, because a thumb that slides a little makes no click.
  function onpointerdown(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    touched = true
    void next()
  }

  // From a keyboard or a screen reader.
  function onclick() {
    if (!touched) void next()
    touched = false
  }

  /** A key that is held down counts once. */
  function onkeydown(event: KeyboardEvent) {
    touched = false
    if (event.repeat) event.preventDefault()
  }

  // Each name gets its full time, also after a tap. Nothing moves while nobody can see it.
  $effect(() => {
    void now
    if (offering.pace === 0 || paused || hidden || done) return
    const timer = setTimeout(next, offering.pace * 1000)
    return () => clearTimeout(timer)
  })

  function onvisibilitychange() {
    hidden = document.hidden
    if (hidden) void offering.flush()
  }

  onMount(() => {
    const release = keepScreenOn(() => {})
    return () => {
      release()
      void offering.flush()
    }
  })
</script>

<svelte:document {onvisibilitychange} />
<svelte:window onpagehide={() => void offering.flush()} />

<div class="page">
  <div class="row">
    <a href="#/offering">Close</a>
    <h1>One by one</h1>
    <span class="script"><ScriptButton /></span>
  </div>

  {#if done}
    <div class="area">
      <p class="big">You have said the last name.</p>
      <p>It is saved as a day of practice.</p>
      <p><a class="filled" href="#/offering">Done</a></p>
    </div>
  {:else}
    <div class="area">
      <!-- The whole area moves on. The button lies over the text, so there is nothing else to hit. -->
      <button type="button" class="tap" aria-label={now === LAST ? 'Finish' : 'Next name'} aria-describedby="offering-name" {onpointerdown} {onclick} {onkeydown} oncontextmenu={(event) => event.preventDefault()}></button>
      <div id="offering-name" class="text" role="status">
        <p class="big" lang={scripts[settings.script].lang}>{show(offeringLine(file.names[now - 1]!.roman))}</p>
        <p><Meaning source={nameSource(name)} english={name.meaning} /></p>
      </div>
      <p class="count"><strong data-testid="place">{now}</strong> of {LAST}</p>
      {#if file.review === 'unreviewed'}<span class="unreviewed">Unreviewed</span>{/if}
      {#if offering.failed}<p role="alert">This could not be saved. Tap to try again.</p>{/if}
    </div>
    <progress max={LAST} value={now} aria-label="Names said"></progress>
    <div class="buttons">
      <button type="button" class="progress-button" disabled={now === 1} onclick={() => offering.back()}>Previous</button>
      {#if offering.pace > 0}
        <button type="button" class="progress-button" onclick={() => (paused = !paused)}>{paused ? 'Go on' : 'Pause'}</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .page { display: flex; flex-direction: column; min-height: calc(100dvh - 3.25rem - env(safe-area-inset-top)); max-width: 44rem; margin: 0 auto; }
  .row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
  .row a { justify-self: start; min-width: 2.75rem; line-height: 2.75rem; }
  .script { justify-self: end; }
  h1 { font-size: 1.25rem; letter-spacing: 0; }
  .area {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    margin: 0.75rem 0 1rem;
    padding: 1.25rem;
    border-radius: 1.5rem;
    background: linear-gradient(150deg, var(--panel), var(--panel-end));
    text-align: center;
  }
  .area p { margin: 0; }
  .tap {
    position: absolute;
    inset: 0;
    z-index: 1;
    border: 0;
    border-radius: inherit;
    background: none;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }
  .tap:active { background: color-mix(in srgb, var(--action) 10%, transparent); }
  .tap:focus-visible { outline-offset: -5px; }
  .text { display: grid; gap: 0.75rem; max-width: 100%; }
  .big { font: calc(2.1rem * var(--scale)) / 1.5 var(--script); overflow-wrap: anywhere; }
  .count { color: var(--muted); }
  strong { color: var(--ink); font-variant-numeric: tabular-nums; }
  progress { width: 100%; height: 0.5rem; accent-color: var(--action); }
  .buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem; margin-top: 0.75rem; }
</style>
