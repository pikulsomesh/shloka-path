<script lang="ts">
  import '../progress/buttons.css'
  import StartReading from '../ekadashi/StartReading.svelte'
  import { onArrival } from '../lib/local'
  import MoreLinks from '../lib/MoreLinks.svelte'
  import Shelf from '../lib/Shelf.svelte'
  import { findText, findVerse, texts, verseTitle } from '../lib/text'
  import { KEY as PLACE, lastPlace } from '../reader/place'
  import Search from '../reader/Search.svelte'
  import ReadText from './ReadText.svelte'

  /** Nothing for the shelf, "text" and the id of a text, a verse id, or a verse id and a name number. */
  let { rest }: { rest: string[] } = $props()

  const chosen = $derived(rest[0] === 'text' ? findText(rest[1]) : findVerse(rest[0] ?? '')?.text)

  let place = $state.raw(lastPlace()?.id)
  $effect(() => {
    void rest
    place = lastPlace()?.id
  })
  $effect(() => onArrival([PLACE], () => (place = lastPlace()?.id)))
  const last = $derived(findVerse(place ?? ''))
  const where = $derived(last && verseTitle(last.verse, last.text.sections.find(({ id }) => id === last.verse.section)!))
</script>

{#if chosen}
  <ReadText {rest} />
{:else}
  <h1>Read</h1>
  <p>
    {#if last}
      <a class="progress-button main" href="#/read/{last.verse.id}">Continue: {last.text.title}, {where}</a>
    {:else}
      <a class="progress-button main" href="#/read/text/{texts[0]!.id}">Start reading: {texts[0]!.title}</a>
    {/if}
  </p>
  <p class="reading"><StartReading outlined /> <a href="#/ekadashi">Ekadashi days</a></p>
  <Search />
  <MoreLinks on="read" title="More to read" brief />
  <Shelf href={({ id }) => `#/read/text/${id}`}><a href="#/my-verses">Read your own verse</a></Shelf>
{/if}

<style>
  .reading { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.25rem; line-height: 2.75rem; }
</style>
