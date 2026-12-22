<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import WordEntry from './WordEntry.svelte'
  import { reportLink } from '../lib/text'
  import WordSound from './WordSound.svelte'
  import { wordClips } from './words'

  interface Props {
    /** Leave out for the learner's own text, which must not end up in a public report. */
    verse?: Verse
    line?: number
    words: Word[]
    onclose: () => void
    /** In its place on the page, next to the text, instead of over it. */
    beside?: boolean
  }
  let { verse, line = 0, words, onclose, beside = false }: Props = $props()

  const clips = $derived(verse?.lines[line] ? wordClips(verse.lines[line], words) : [])

  function open(dialog: HTMLDialogElement) {
    if (beside) dialog.show()
    else dialog.showModal()
    dialog.focus({ preventScroll: true }) // Otherwise the first link or button inside is highlighted.
  }

  let dialog: HTMLDialogElement

  /** The browser only does this itself for a dialog over the page. */
  function closeOnEscape(event: KeyboardEvent) {
    if (!beside || event.key !== 'Escape' || event.defaultPrevented || event.target instanceof HTMLInputElement) return
    dialog.close()
  }
</script>

<svelte:window onkeydown={closeOnEscape} />

<dialog
  bind:this={dialog}
  class={{ beside }}
  {@attach open}
  {onclose}
  tabindex="-1"
  onclick={(event) => !beside && event.target === event.currentTarget && event.currentTarget.close()}
  aria-label="About {words.map((word) => word.form).join(', ')}"
>
  <div class="body">
    {#each clips as clip (clip.id)}<WordSound {clip} />{/each}
    {#each words as word, i (i)}<WordEntry {word} />{/each}
    <footer>
      {#if verse}<a href={reportLink(verse, line, words)} target="_blank" rel="noreferrer">Report a mistake</a>{/if}
      <button type="button" onclick={(event) => event.currentTarget.closest('dialog')?.close()}>Close</button>
    </footer>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 34rem;
    max-height: 80dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1rem 1rem 0 0;
    background: var(--raised);
    color: var(--ink);
    overflow: auto;
    outline: none;
    overscroll-behavior: contain;
  }
  dialog::backdrop { background: rgb(24 14 8 / 0.55); }
  @media (min-width: 48rem) {
    dialog { margin: auto; border-radius: 1rem; }
  }
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) and (orientation: portrait) {
    dialog { max-width: 44rem; margin: auto auto 0; border-radius: 1rem 1rem 0 0; }
  }
  .beside { position: static; max-height: none; margin: 0; border: 1px solid var(--line); overflow: visible; }
  .beside footer { border-radius: 0 0 1rem 1rem; }
  .body { padding: 1.25rem 1.25rem 0; }
  footer {
    position: sticky;
    bottom: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 1rem -1.25rem 0;
    padding: 0.6rem 1.25rem max(0.6rem, env(safe-area-inset-bottom));
    background: var(--raised);
    border-top: 1px solid var(--line);
  }
  footer a { line-height: 2.75rem; }
  button { min-height: 2.75rem; margin-left: auto; padding: 0 1.25rem; border: 1px solid var(--line); border-radius: 1.4rem; background: var(--paper); cursor: pointer; }
</style>
