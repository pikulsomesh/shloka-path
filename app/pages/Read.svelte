<script lang="ts">
  import '../progress/buttons.css'
  import StartReading from '../ekadashi/StartReading.svelte'
  import { onArrival } from '../lib/local'
  import MoreLinks from '../lib/MoreLinks.svelte'
  import Shelf from '../lib/Shelf.svelte'
  import { findVerse, textAt, texts, verseTitle } from '../lib/text'
  import { KEY as PLACE, lastPlace } from '../reader/place'
  import LongBooks from '../books/LongBooks.svelte'
  import Search from '../reader/Search.svelte'
  import { settings } from '../lib/settings.svelte'
  import ReadPages from '../reader/ReadPages.svelte'
  import ReadText from './ReadText.svelte'

  /** Nothing for the shelf, "text" and the id of a text, a verse id, or a verse id and a name number. */
  let { rest }: { rest: string[] } = $props()

  const chosen = $derived(textAt(rest))

  let place = $state.raw(lastPlace()?.id)
  $effect(() => {
    void rest
    place = lastPlace()?.id
  })
  $effect(() => onArrival([PLACE], () => (place = lastPlace()?.id)))
  const last = $derived(findVerse(place ?? ''))
  const where = $derived(last && verseTitle(last.verse, last.text.sections.find(({ id }) => id === last.verse.section)!))
</script>

{#if chosen && settings.pages === 'scroll'}
  <ReadText {rest} />
{:else if chosen}
  <ReadPages {rest} text={chosen} />
{:else}
  <h1>Read</h1>
  <p>
    {#if last}
      <a class="progress-button main" href="#/read/{last.verse.id}">Continue: {last.text.title}, {where}</a>
    {:else}
      <a class="progress-button main" href="#/read/text/{texts[0]!.id}">Start reading: {texts[0]!.title}</a>
    {/if}
  </p>
  <p class="reading"><StartReading outlined /> <a class="go" href="#/ekadashi">Ekadashi days</a></p>
  <Search />
  <MoreLinks on="read" title="More to read" brief />
  <Shelf href={({ id }) => `#/read/text/${id}`}><LongBooks /><a class="go" href="#/my-verses">Read your own verse</a></Shelf>
{/if}

<style>
  .reading { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.25rem; line-height: 2.75rem; }
</style>
