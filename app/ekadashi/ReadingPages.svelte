<script lang="ts">
  import { texts } from '../lib/text'
  import { progress } from '../progress/progress.svelte'
  import Elsewhere from '../reader/Elsewhere.svelte'
  import TextPages from '../reader/TextPages.svelte'
  import { cameFrom } from './came-from'
  import { PLACE, savedPlace, savedView, savePlace, saveView, type ReadingView } from './saved'

  /** The full reading, one page after another. Reading.svelte is the same on one long page. */
  let { onfinish }: { onfinish: () => void } = $props()

  const from = cameFrom()

  const text = texts.find(({ id }) => id === 'vsn')!
  const closing = texts.filter(({ id }) => ['pancayudha', 'dvadasanama-panjara', 'apaduddharaka-rama'].includes(id))

  let view = $state<ReadingView>(savedView())
  $effect(() => saveView(view))
  let at = $state(savedPlace())
  let finishing = $state<'no' | 'saving' | 'failed'>('no')

  /** Counts as a full reading, because the learner says so. The place is kept if it could not be saved. */
  async function done() {
    finishing = 'saving'
    try {
      await progress.record({ kind: 'reading', text: text.id })
    } catch {
      finishing = 'failed'
      return
    }
    savePlace(null)
    onfinish()
    location.hash = '#/ekadashi'
  }
</script>

<TextPages {text} {at} bind:view onturn={({ id }) => savePlace(id === text.verses[0]!.id ? null : id)} close={from}>
  {#snippet notice()}<Elsewhere key={PLACE} there={savedPlace} here={savedPlace} show={(id) => (at = id)} />{/snippet}
  {#snippet finish()}<button class="last" type="button" disabled={finishing === 'saving'} onclick={done}>Finish the reading</button>{/snippet}
  {#snippet after()}
    <p role="status">{finishing === 'failed' ? 'The reading could not be saved on this device. Please try again.' : ''}</p>
    <h2>Closing stotrams</h2>
    <ul>{#each closing as stotram (stotram.id)}<li><a href="#/read/{stotram.verses[0]?.id}">{stotram.title}</a></li>{/each}</ul>
  {/snippet}
</TextPages>

<style>
  h2 { font-size: 1.1rem; }
  ul { list-style: none; margin: 0; padding: 0; }
  a { line-height: 2.75rem; text-decoration: none; }
</style>
