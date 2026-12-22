<script lang="ts">
  import { t } from '../lib/labels'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import { deviceVoice } from '../device-voice/device-voice.svelte'
  import { addressOf, books, soundNote, type Book, type Mode } from './catalog'
  import { favouriteBooks } from './mine.svelte'
  import { openedBooks } from './opened.svelte'

  /** The books of this reader, on top of Read, Listen and Practise. Everything else is in the Library. */
  let { mode, note }: { mode: Mode; /** A few words beside a book, such as how much of it was learned. */ note?: (book: Book) => string } = $props()

  const id = $props.id()
  const MOST = 6
  const LAST = 3
  const usable = $derived(books.filter((book) => book.opens[mode]))
  const favourites = $derived(favouriteBooks().filter((book) => book.opens[mode]))
  const last = $derived(openedBooks().filter((book) => book.opens[mode] && !favourites.includes(book)).slice(0, LAST))
  const start = $derived(favourites.length || last.length ? [] : usable.slice(0, LAST))
  const all = $derived(`#/library/for=${mode}${mode === 'listen' ? `/sound=ready${deviceVoice.on ? ',made' : ''}` : ''}`)
</script>

{#snippet list(name: string, heading: string, some: Book[])}
  <section>
    <h2 id="{id}-{name}">{heading}</h2>
    <ul aria-labelledby="{id}-{name}">
      {#each some as book (book.id)}
        {const said = $derived(note ? note(book) : mode === 'listen' ? soundNote(book) : '')}
        <li class="opens">
          <a href={addressOf(book, mode)}>{book.title}</a>
          <LanguageTag language={book.language} />
          {#if said}<span>{said}</span>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/snippet}

<div class="mine">
  {#if favourites.length > 0}{@render list('favourites', t('Your favourites'), favourites.slice(0, MOST))}{/if}
  {#if last.length > 0}{@render list('last', t('Used last'), last)}{/if}
  {#if start.length > 0}{@render list('start', t('Good ones to begin with'), start)}{/if}
</div>
{#if favourites.length > MOST}<p><a class="go" href="#/library/for={mode}/mine=favourites">All your favourites</a></p>{/if}
{#if favourites.length === 0}<p class="hint">Tap the heart beside a book in the Library, and it stands here on top.</p>{/if}
<p><a class="chip" href={all}>{t`Choose from all ${usable.length} books`}</a></p>

<style>
  .mine { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: 0 2.5rem; margin-top: 1rem; }
  h2 { margin: 0; color: var(--muted); font: 600 0.9rem/1.8 var(--ui); }
  ul { list-style: none; margin: 0 0 0.75rem; padding: 0; border-top: 1px solid var(--line); }
  li { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.75rem; border-bottom: 1px solid var(--line); }
  a:not(.chip, .go) { padding: 0.6rem 0; font-weight: 600; line-height: 1.55; }
  li > span { margin-left: auto; color: var(--muted); font-size: 0.9rem; }
  .hint { color: var(--muted); }
</style>
