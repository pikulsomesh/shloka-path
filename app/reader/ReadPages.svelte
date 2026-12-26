<script lang="ts">
  import { untrack } from 'svelte'
  import type { Verse } from '../../content/types'
  import { settings } from '../lib/settings.svelte'
  import { noteText } from '../library/opened.svelte'
  import { findVerse, type Text } from '../lib/text'
  import Elsewhere from './Elsewhere.svelte'
  import { keepPlaceIn, KEY as PLACE, lastPlace, placeAt, placeIn, placeInHistory, savePlace } from './place'
  import TextPages from './TextPages.svelte'
  import { verseChoice } from './views'

  /** "text" and the id of a text, a verse id, or a verse id and a name number. */
  let { rest, text }: { rest: string[]; text: Text } = $props()

  /** Back in the browser returns to the page that was left. A book opens where it was left. An address opens at its verse. */
  const opening = $derived.by(() => {
    const back = placeInHistory()?.id
    if (back && findVerse(back)?.text === text) return { at: back }
    if (rest[0] !== 'text') return { at: rest[0], name: Number(rest[1]) || undefined }
    const last = lastPlace()?.id
    return { at: placeIn(text.id) ?? (last && findVerse(last)?.text === text ? last : undefined) }
  })
  let moved = $state<{ at: string }>()
  $effect(() => {
    void opening
    untrack(() => (moved = undefined))
  })

  let now = ''
  function onturn(verse: Verse) {
    now = verse.id
    noteText(text.id)
    keepPlaceIn(text.id, verse.id)
    savePlace(placeAt(verse.id))
    // The address follows without a new step in the history, so that Back leaves the book at once.
    const named = rest[0] === verse.id && rest[1] ? `/${rest[1]}` : ''
    history.replaceState(history.state, '', `#/read/${verse.id}${named}`)
  }
</script>

<TextPages {text} {...moved ?? opening} bind:view={() => verseChoice(settings.view), (view) => (settings.view = view)} {onturn} close="#/read">
  {#snippet notice()}<Elsewhere key={PLACE} there={() => lastPlace()?.id} here={() => now} show={(id) => (findVerse(id)?.text === text ? (moved = { at: id }) : (location.hash = `#/read/${id}`))} />{/snippet}
  {#snippet finish()}<a class="last" href="#/read">Finish</a>{/snippet}
</TextPages>
