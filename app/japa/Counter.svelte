<script lang="ts">
  import { onMount } from 'svelte'
  import { keepScreenOn } from '../ekadashi/wake-lock'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import '../progress/buttons.css'
  import { BEADS, japa, rounds } from './count.svelte'
  import ItemText from './ItemText.svelte'
  import { t } from '../lib/labels'

  const item = $derived(japa.item)
  const count = $derived(japa.beads(item.key))
  const done = $derived(rounds(item.key))

  let message = $state('')
  /** A touch has been counted already when the browser reports its click. */
  let touched = false

  function add() {
    const finished = japa.add(item.key)
    message = finished ? t('Round finished.') : ''
    if (japa.vibrate) navigator.vibrate?.(finished ? [250, 120, 250] : 25)
  }

  // Counts as the finger lands, because a thumb that slides a little makes no click.
  function onpointerdown(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    touched = true
    add()
  }

  /** What is left is a click from a screen reader or another aid, which comes without a touch. */
  function onclick(event: MouseEvent) {
    if (event.detail === 0 || !touched) add()
    touched = false
  }

  const isPress = ({ key }: KeyboardEvent) => key === ' ' || key === 'Enter'

  // Counts as the key goes down, once however long it is held. The browser can drop its own click when a touch comes just before.
  function onkeydown(event: KeyboardEvent) {
    if (!isPress(event)) return
    event.preventDefault()
    if (!event.repeat) add()
  }

  /** Some browsers make a click for the space bar here, even so. */
  function onkeyup(event: KeyboardEvent) {
    if (isPress(event)) event.preventDefault()
  }

  onMount(() => {
    japa.refresh()
    void japa.settle(item.key)
    return keepScreenOn(() => {})
  })
</script>

<svelte:window onstorage={() => japa.refresh()} />

<div class="page">
  <div class="row">
    <a href="#/japa">Close</a>
    <h1>Japa</h1>
    <span class="script"><ScriptButton /></span>
  </div>

  <div class="area">
    <!-- The whole area counts. The button lies over the text, so there is nothing else to hit. -->
    <button type="button" class="tap" aria-label="Count one" aria-describedby="japa-count" {onpointerdown} {onclick} {onkeydown} {onkeyup} oncontextmenu={(event) => event.preventDefault()}></button>
    <div class="text">
      <ItemText {item} />
      {#if item.line && settings.view !== 'printed' && item.verse.review.breaks === 'unreviewed'}<span class="unreviewed">Unreviewed</span>{/if}
    </div>
    <div class="mala">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="55" pathLength={BEADS} />
        <circle class="done" cx="60" cy="60" r="55" pathLength={BEADS} stroke-dasharray="{count} {BEADS}" />
      </svg>
      <p id="japa-count"><strong data-testid="count">{count}</strong> <span>of {BEADS}</span></p>
    </div>
    <p class="rounds">Rounds today: {done.today}</p>
    <p class="message" role="status">{japa.failed ? 'The finished round could not be saved. The next count tries again.' : message}</p>
  </div>

  <button type="button" class="progress-button" disabled={count === 0} onclick={() => japa.takeBack(item.key, 1)}>Take one back</button>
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
  .text { max-width: 100%; }
  .mala { position: relative; display: grid; place-items: center; width: clamp(9rem, 32dvh, min(15rem, 70vw)); aspect-ratio: 1; }
  svg { position: absolute; inset: 0; transform: rotate(-90deg); }
  circle { fill: none; stroke: color-mix(in srgb, var(--action) 22%, transparent); stroke-width: 6; }
  .done { stroke: var(--action); }
  .mala p { display: grid; margin: 0; }
  strong { font: 700 4.5rem/1 var(--verse); font-variant-numeric: tabular-nums; }
  .rounds, .message { margin: 0; }
  .message { min-height: 1.55em; }
  .progress-button { align-self: center; }
</style>
