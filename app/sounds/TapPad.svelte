<script lang="ts">
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import type { Judged } from './beat'
  import type { Syllable } from './syllables'

  interface Props {
    syllables: Syllable[]
    /** How many syllables have been tapped. */
    count: number
    /** What the taps were like, once every syllable has one. */
    judged?: Judged
    /** Gets the moment of the tap, in milliseconds. */
    ontap: (at: number) => void
  }
  let { syllables, count, judged, ontap }: Props = $props()

  let pad: HTMLButtonElement
  /** A touch has been counted already when the browser reports its click. */
  let touched = false

  const written = (i: number) => show(syllables[i]!.roman, syllables[i - 1]?.roman)
  const listed = (wanted: string) => syllables.flatMap((_, i) => (judged?.verdicts[i] === wanted ? [written(i)] : [])).join(', ')
  const rushed = $derived(listed('rushed'))
  const held = $derived(listed('held'))
  const lang = $derived(scripts[settings.script].lang)

  // The moment comes from the event, so a busy phone does not make a tap late.
  function onpointerdown(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    touched = true
    ontap(event.timeStamp)
  }

  /** What is left is a click from a screen reader or another aid, which comes without a touch. */
  function onclick(event: MouseEvent) {
    if (event.detail === 0 || !touched) ontap(event.timeStamp)
    touched = false
  }

  const isPress = ({ key }: KeyboardEvent) => key === ' ' || key === 'Enter'

  function onkeydown(event: KeyboardEvent) {
    if (!isPress(event)) return
    event.preventDefault()
    if (!event.repeat) ontap(event.timeStamp)
  }

  /** Some browsers make a click for the space bar here, even so. */
  function onkeyup(event: KeyboardEvent) {
    if (isPress(event)) event.preventDefault()
  }

  // Ready for the space bar at once, and again whenever the verse starts over.
  $effect(() => {
    if (count === 0) pad.focus()
  })
</script>

<!-- After the last syllable the pad stays where it is and does nothing, so that a tap too many cannot wipe the result. -->
<button
  bind:this={pad}
  type="button"
  class={{ done: judged }}
  aria-disabled={judged ? true : undefined}
  aria-describedby="tap-help"
  {onpointerdown}
  {onclick}
  {onkeydown}
  {onkeyup}
  oncontextmenu={(event) => event.preventDefault()}
>
  {#if judged}<span>Finished</span>{:else}
    <span class="syllable" {lang} aria-hidden="true">{written(count)}</span>
    <span>{count === 0 ? 'Tap to begin' : 'Tap'}</span>
  {/if}
</button>
<div class="result" role="status">
  {#if judged}
    {#if judged.even}
      <p><strong>Your taps came almost evenly.</strong> Stay on each heavy syllable about twice as long as on a light one.</p>
    {:else if rushed}
      <p><strong>Hold these longer:</strong> <span class="sanskrit" {lang}>{rushed}</span></p>
    {:else if !held}
      <p><strong>Well kept.</strong> Every heavy syllable had its time.</p>
    {/if}
    {#if held}<p><strong>Let these go sooner:</strong> <span class="sanskrit" {lang}>{held}</span></p>{/if}
  {/if}
</div>
<p class="help" id="tap-help">
  Tap once for each syllable, at your own pace, and stay on a heavy one for as long as two light ones. Breathe after each quarter: its last syllable is not judged. On a keyboard, use the space bar. Only your taps are timed. Nothing listens to your voice.
</p>

<style>
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    max-width: 40rem;
    min-height: 9rem;
    border: 0;
    border-radius: 1.5rem;
    background: linear-gradient(150deg, var(--panel), var(--panel-end));
    cursor: pointer;
    /* A finger that slides a little must not scroll the page away. */
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }
  button:not(.done):active { background: var(--panel-end); }
  .done { cursor: default; }
  .syllable { font: 2.5rem/1.5 var(--script); }
  .result { margin: 0.75rem 0; }
  .sanskrit { font: 1.25rem/1.6 var(--script); }
  .help { color: var(--muted); }
  @media (forced-colors: active) {
    button { outline: 1px solid; }
  }
</style>
