<script lang="ts">
  import type { Verse } from '../../content/types'
  import { t } from '../lib/labels'
  import type { Text } from '../lib/text'
  import { progress } from '../progress/progress.svelte'
  import PartText from './PartText.svelte'

  /** One person's part of a reading that was shared out, as the link gave it. */
  let { text, verses }: { text: Text; verses: Verse[] } = $props()

  let busy = $state(false)
  let done = $state(false)
  let failed = $state(false)

  async function finish() {
    busy = true
    failed = false
    try {
      await progress.record({ kind: 'shared-part', from: verses[0]!.id, to: verses.at(-1)!.id })
      done = true
    } catch {
      failed = true
    } finally {
      busy = false
    }
  }
</script>

<PartText {text} {verses} heading={t('Your part')} close="#/today">
  {#if !done}
    <p><button type="button" class="progress-button main" disabled={busy} onclick={finish}>I have read this</button></p>
  {/if}
  <div role="status">
    {#if done}
      <p><strong>Your part is read.</strong> The others read the rest.</p>
      <p><a class="progress-button" href="#/read/{verses[0]!.id}">See these verses with their meanings</a></p>
    {/if}
  </div>
  {#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}
</PartText>
