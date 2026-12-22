<script lang="ts" module>
  export type Reading = 'easy' | 'printed'
  export type Extra = 'none' | 'verse' | 'word'
</script>

<script lang="ts">
  import { writeTime } from '../lib/dates'
  import { t } from '../lib/labels'
  import type { Meanings, Verse } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { settings, show } from '../lib/settings.svelte'
  import type { Section, Text } from '../lib/text'
  import { languages } from '../meanings/languages'
  import Meaning from '../meanings/Meaning.svelte'
  import { verseSource } from '../meanings/sources'
  import WordMeaning from '../meanings/WordMeaning.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import SecondLine from '../reader/SecondLine.svelte'

  interface Props {
    text: Text
    sections: Section[]
    title: string
    reading: Reading
    /** The size of the verses on paper, in points. */
    letters: string
    extra: Extra
    meanings: Meanings
  }
  let { text, sections, title, reading, letters, extra, meanings }: Props = $props()

  const verses = $derived(sections.flatMap(({ verses }) => verses))
  const isUnreviewed = ({ review }: Verse) => review.breaks === 'unreviewed'
  const every = $derived(verses.every(isUnreviewed))
  const some = $derived(verses.some(isUnreviewed))
  const meaningOf = (verse: Verse) => verse.meaning ?? meanings.verses[verse.id]?.meaning
  const today = $derived(writeTime(new Date(), { day: 'numeric', month: 'long', year: 'numeric' }))
</script>

<div class="pages" style:--line-size="{letters}pt">
  <h2 class="title">{title}</h2>
  {#if some || extra !== 'none'}
    <p class="note">
      <strong>Unreviewed.</strong>
      {#if some}{every ? 'The word breaks' : 'The word breaks of the verses marked “Unreviewed”'} have not been checked by a person yet.{/if}
      {#if extra !== 'none'}The meanings have not been checked by a person yet either.{/if}
      {#if extra !== 'none' && settings.meanings !== 'en'}Claude translated them into {t(languages[settings.meanings].name)}, and what is not translated is in English.{/if}
    </p>
  {/if}
  {#if reading === 'easy'}
    <p class="note">
      A hyphen is a place to split a long word. Do not pause there.
      {#if settings.marks === 'on'}A line under a letter means a long vowel, held for two beats. A shaded letter is a sound that changed because two words meet.{/if}
    </p>
  {/if}

  {#each sections as section (section.id)}
    {#if text.sections.length > 1 && sections.length > 1}<h3>{section.title}</h3>{/if}
    {#each section.verses as verse (verse.id)}
      <article>
        {#if verse.number || (some && !every && isUnreviewed(verse))}
          <p class="number">{verse.number ?? ''} {#if !every && isUnreviewed(verse)}<span class="unreviewed">Unreviewed</span>{/if}</p>
        {/if}
        {#if verse.speaker}<div class="speaker"><SanskritLine line={verse.speaker} view={reading} metre="prose" /></div>{/if}
        {#each verse.lines as line, i (i)}
          <SanskritLine {line} view={reading} metre={verse.metre} end={dandaAfter(verse, i)} />
          <SecondLine {line} view={reading} />
        {/each}
        {#if extra === 'word'}
          <ul>
            {#each verse.lines as line, i (i)}
              {#each line.words as word, k (k)}
                <li>{#if word.name}<span class="n">{word.name}</span>{/if} <span class="word" lang="sa">{show(word.form)}</span> = <WordMeaning {word} /></li>
              {/each}
            {/each}
          </ul>
        {/if}
        {#if extra !== 'none' && meaningOf(verse)}
          <p class="meaning"><Meaning source={verseSource(verse)} english={meaningOf(verse)!} /></p>
        {/if}
      </article>
    {/each}
  {/each}

  <footer>
    <p>Sanskrit text: {text.source}. {text.licence}.</p>
    {#if extra !== 'none'}<p>The app names the source of each meaning. Those without a source of their own were written by Claude, an AI model.</p>{/if}
    <p>Made with Shloka Path on {today}. Corrections appear at pikulsomesh.github.io/shloka-path.</p>
  </footer>
</div>

<style>
  /* Points, so that the letters have their true size on paper. The reader's own verse size is for the screen. */
  .pages { --scale: 1; margin: 1rem 0; padding: 1.25rem; border: 1px solid var(--line); background: var(--raised); overflow-wrap: break-word; }
  .title { margin: 0 0 0.75rem; font-size: 1.9rem; }
  h3 { margin: 1.75rem 0 0.5rem; font-size: 1.35rem; }
  p { max-width: none; }
  .note, footer { color: var(--muted); font-size: 0.875rem; }
  article { padding: 0.6rem 0; }
  .number { margin: 0; color: var(--muted); font-size: 0.875rem; }
  .speaker { color: var(--muted); }
  .meaning { margin: 0.35rem 0 0; }
  ul { margin: 0.35rem 0; padding: 0; list-style: none; columns: 17rem; column-gap: 2rem; }
  li { margin-bottom: 0.25rem; break-inside: avoid; }
  .n { color: var(--muted); font-size: 0.8em; }
  .word { font: 1.15em/1.4 var(--script); }
  footer { margin-top: 2rem; padding-top: 0.75rem; border-top: 1px solid var(--line); }
  @media print {
    .pages { margin: 0; padding: 0; border: 0; background: none; font-size: 11pt; }
    footer { break-inside: avoid; }
    /* Printers leave shading out unless asked. In black and white it comes out grey. */
    .pages :global(.changed) { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  }
</style>
