<script lang="ts">
  import { onArrival, takeArrival } from '../lib/local'
  import { holdInView } from '../lib/scroll'
  import { findVerse, verseTitle } from '../lib/text'
  import { inText } from '../lib/titles'

  interface Props {
    /** Where the browser keeps the place. */
    key: string
    /** The verse reached on another device. */
    there: () => string | null | undefined
    /** The verse on the screen now. */
    here: () => string | null | undefined
    /** Shows a verse. Without it, the page is scrolled there. */
    show?: (id: string) => void
  }
  let { key, there, here, show }: Props = $props()

  // Kept apart from the saved place, which moves on as soon as the learner scrolls here.
  let reached = $state('')
  const found = $derived(findVerse(reached))
  const title = $derived.by(() => {
    const section = found?.text.sections.find(({ verses }) => verses.includes(found.verse))
    return found && section ? inText(found.text, verseTitle(found.verse, section)) : ''
  })

  const offer = (id: string | null | undefined) => (reached = id && id !== here() ? id : '')

  $effect(() => {
    const stop = onArrival([key], () => {
      takeArrival(key)
      offer(there())
    })
    // Sync can be quicker than the page. The place is read now, before the page saves its own, and compared once the
    // page has settled on its verse.
    const early = takeArrival(key) ? there() : null
    const settled = early ? setTimeout(() => offer(early), 1_000) : undefined
    return () => {
      stop()
      clearTimeout(settled)
    }
  })

  function go() {
    const article = !show && document.getElementById(reached)
    if (show) show(reached)
    else if (article) void holdInView(article)
    else location.hash = `#/read/${reached}`
    reached = ''
  }
</script>

<!-- Never moves the page by itself, because the learner may be in the middle of a line. -->
<div role="status">
  {#if title}
    <p>
      <span>On another device: {title}</span>
      <button type="button" onclick={go}>Go there</button>
      <button type="button" onclick={() => (reached = '')}>Stay here</button>
    </p>
  {/if}
</div>

<style>
  p { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; margin: 0.25rem 0 0; padding: 0 0.75rem; background: var(--accent-wash); border-radius: 0.5rem; }
  span { flex: 1 1 auto; }
  button { min-height: 2.75rem; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 600; cursor: pointer; }
</style>
