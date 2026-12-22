<script lang="ts">
  import { t } from '../lib/labels'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import BookHeart from './BookHeart.svelte'
  import { addressOf, helpOf, lengthOf, modes, soundNote, type Book, type Mode } from './catalog'
  import { kinds } from './filing'

  let { book, mode, first = false }: { book: Book; mode?: Mode; first?: boolean } = $props()

  /** The three ways in, with the one that was asked for in front. Learning by heart is inside Practise. */
  const ways = $derived((['read', 'listen', 'practise', 'by-heart'] as const)
    .filter((way) => book.opens[way] && (way !== 'by-heart' || way === mode))
    .toSorted((a, b) => Number(b === mode) - Number(a === mode)))
  const facts = $derived([t(kinds[book.kind]), book.language === 'sa' ? t('Sanskrit') : '', lengthOf(book), helpOf(book)].filter(Boolean))
</script>

<li>
  <div class="head">
    <h2><a href={addressOf(book, mode)}>{book.title}</a></h2>
    <LanguageTag language={book.language} />
    {#if first && book.first}<span class="tag">A good first one</span>{/if}
  </div>
  <div class="heart"><BookHeart {book} /></div>
  {#if book.about}<p>{t(book.about)}</p>{/if}
  <p class="facts">{#each facts as fact, i (i)}<span>{fact}</span>{/each}<span class={{ sound: true, ready: book.sound.heard > 0 }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />{#if book.sound.heard > 0}<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />{:else}<path d="M16 10l4 4M20 10l-4 4" />{/if}</svg>
      {soundNote(book)}</span></p>
  <p class="ways">
    {#each ways as way (way)}<a class="chip" href={book.opens[way]} aria-label="{t(modes[way])}: {book.title}">{t(modes[way])}</a>{/each}
  </p>
</li>

<style>
  li { display: grid; grid-template-columns: 1fr auto; gap: 0 0.5rem; padding: 0.75rem 0 1rem; border-top: 1px solid var(--line); }
  li > * { grid-column: 1 / -1; }
  .head { grid-column: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.75rem; min-width: 0; }
  .heart { grid-area: 1 / 2; margin-right: -0.6rem; }
  h2 { margin: 0; font-size: 1.3rem; overflow-wrap: anywhere; }
  h2 a { display: inline-block; padding: 0.45rem 0; color: var(--ink); }
  p { margin: 0 0 0.35rem; }
  .tag { padding: 0 0.6rem; border-radius: 1rem; background: var(--accent-wash); font: 600 0.85rem/1.7 var(--ui); }
  .facts { display: flex; flex-wrap: wrap; gap: 0 0.5rem; max-width: none; color: var(--muted); font-size: 0.9rem; }
  .facts > span:not(:last-child)::after { content: '·'; margin-left: 0.5rem; }
  .sound { display: inline-flex; align-items: center; gap: 0.3rem; }
  .ready { color: var(--ink); font-weight: 600; }
  svg { flex: none; width: 1.1rem; height: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  .ways { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.35rem 0 0; }
  @media (hover: hover) { h2 a:hover { color: var(--accent); } }
</style>
