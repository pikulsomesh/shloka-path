<script lang="ts">
  import { untrack } from 'svelte'
  import { progress } from '../progress/progress.svelte'
  import { keeping, step } from './keeping.svelte'
  import PartText from './PartText.svelte'

  // Kept as it was when the page opened, so that another tab or device cannot change the verses while they are read.
  const { vow, text, verses, heading } = untrack(() => ({
    vow: keeping.vow!,
    text: keeping.text!,
    verses: keeping.standing!.next!,
    heading: step(keeping.vow!.way, keeping.standing!.done + 1, keeping.standing!.total),
  }))

  let busy = $state(false)
  let failed = $state(false)

  async function finish() {
    busy = true
    failed = false
    try {
      await progress.record(vow.way === 'parts' ? { kind: 'part', vow: vow.id, to: verses.at(-1)!.id } : { kind: 'reading', text: text.id })
      location.hash = '#/vow'
    } catch {
      failed = true
      busy = false
    }
  }
</script>

<PartText {text} {verses} {heading} close="#/vow">
  <p><button type="button" class="progress-button main" disabled={busy} onclick={finish}>I have read this</button></p>
  {#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}
</PartText>
