<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { settings, show } from '../lib/settings.svelte'
  import { nameOf } from '../lib/text'
  import Commentary from './Commentary.svelte'

  interface Props {
    verse: Verse
    title: string
    onpick: (line: number, words: Word[]) => void
  }
  let { verse, title, onpick }: Props = $props()

  const printedWords = (line: Verse['lines'][number]) => {
    const text = settings.view === 'easy' ? line.easy : line.printed
    return text.split(' ').map((word, i, all) => ({
      pieces: word.split('-'),
      words: line.words.filter((item) => item.at.includes(i)),
      last: i === all.length - 1,
    }))
  }
</script>

<article id={verse.id} data-script={settings.script} aria-labelledby="{verse.id}-title">
  <header>
    <h2 id="{verse.id}-title">{title}</h2>
    {#if verse.review.breaks === 'unreviewed'}<span class="label">Unreviewed</span>{/if}
  </header>

  {#if verse.speaker}<p class="sanskrit speaker" lang="sa">{show(settings.view === 'easy' ? verse.speaker.easy : verse.speaker.printed)}</p>{/if}
  {#if settings.view === 'meaning'}
    <ul class="names">
      {#each verse.lines as line, i (i)}
        {#each line.words as word, k (k)}
          <li>
            <button type="button" onclick={() => onpick(i, [word])}>
              <span class="sanskrit" lang="sa">{word.parts.map(show).join(' + ')}</span>
              <span class="meaning">{nameOf(word)?.meaning ?? word.meaning ?? ''}</span>
            </button>
          </li>
        {/each}
      {/each}
    </ul>
  {:else}
    {#each verse.lines as line, i (i)}
      <p class="line sanskrit" lang="sa">
        {#each printedWords(line) as word, k (k)}
          {k > 0 ? ' ' : ''}<button type="button" onclick={() => onpick(i, word.words)}
            >{#each word.pieces as piece, p (p)}{#if p > 0}<span class="break">-</span><wbr />{/if}{show(piece)}{/each}{#if word.last && dandaAfter(verse, i)}<span class="danda" aria-hidden="true">&nbsp;{dandaAfter(verse, i)}</span>{/if}</button
          >
        {/each}
      </p>
    {/each}
  {/if}
  {#if verse.meaning}<p class="meaning">{verse.meaning}</p>{/if}
  {#if verse.commentary}
    <Commentary title="Translation and commentary" source="R. A. Sastry, 1927, with Śaṅkara’s comments mixed in." text={verse.commentary} />
  {/if}
</article>

<style>
  article { padding: 1.5rem 0; border-top: 1px solid var(--line); scroll-margin-top: calc(var(--bar, 4rem) + 0.25rem); }
  header { display: flex; align-items: baseline; gap: 0.75rem; margin-bottom: 0.35rem; }
  h2 { margin: 0; font: 400 0.9rem var(--ui); color: var(--muted); }
  .label { font-size: 0.8rem; color: var(--mark); background: var(--mark-wash); padding: 0.1rem 0.5rem; border-radius: 1rem; }
  .sanskrit { font-family: var(--verse); }
  [data-script='devanagari'] .sanskrit { font-family: var(--deva); }
  .line { max-width: none; margin: 0; font-size: calc(1.45rem * var(--scale)); line-height: 1.75; }
  [data-script='devanagari'] .line { line-height: 1.95; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-align: left; }
  .line button { display: inline; padding: 0.15rem 0; border-radius: 0.3rem; }
  @media (hover: hover) {
    .line button:hover, .names button:hover { background: var(--mark-wash); }
  }
  .break { color: var(--mark); font-weight: 700; padding: 0 0.06em; }
  .danda { color: var(--muted); font-family: var(--deva); }
  .speaker { color: var(--muted); }
  .names { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: 0 2rem; }
  .names button { display: block; width: 100%; padding: 0.5rem 0; }
  .names .sanskrit { display: block; font-size: calc(1.25rem * var(--scale)); line-height: 1.45; }
  .meaning { display: block; color: var(--muted); }
</style>
