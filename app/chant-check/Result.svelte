<script lang="ts">
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import type { Shown } from './syllables'
  import { tipText } from './words'

  let { syllables, words, extras, hear }: {
    syllables: Shown[]
    /** The printed words of the line. */
    words: string[]
    /** Syllables that are not in the line. */
    extras: string[]
    /** Plays the line from a word. Missing when there is nothing to play. */
    hear?: (word: number) => void
  } = $props()

  /** More than this at once is too much to work on. */
  const AT_ONCE = 4

  const fix = $derived(syllables.filter(({ verdict }) => verdict === 'practise'))
  const unclear = $derived(syllables.filter(({ verdict }) => verdict === 'unclear').length)
  const lang = $derived(scripts[settings.script].lang)
  // labels
  const spoken: Record<Shown['verdict'], string> = {
    good: 'right',
    practise: 'to look at',
    unclear: 'not sure',
  }
</script>

<ul class="line" {lang}>
  {#each syllables as { text, verdict }, i (i)}
    <li class={[verdict, { ends: syllables[i + 1]?.begins }]} data-verdict={verdict}>
      {show(text)}
      <span aria-hidden="true">{verdict === 'good' ? '✓' : verdict === 'practise' ? '✗' : '?'}</span>
      <span class="hidden" lang="en">{spoken[verdict]}</span>
    </li>
  {/each}
</ul>
{#if unclear > 0}<p class="quiet">? means the app is not sure. It is not a mistake.</p>{/if}

{#if fix.length > 0}
  <ol class="fix" aria-label="Syllables to look at">
    {#each fix.slice(0, AT_ONCE) as { text, heard, word, tip }, i (i)}
      <li>
        <div>
          <p><strong {lang}>{show(text)}</strong> <span class="quiet word">in {show(words[word] ?? '')}</span></p>
          <p>{#if heard}It sounded like <b {lang}>{show(heard)}</b>.{:else}It was not heard.{/if} {tipText(tip)}</p>
        </div>
        {#if hear}<button type="button" class="progress-button" aria-label="Hear it: {show(words[word] ?? '')}" onclick={() => hear(word)}>Hear it</button>{/if}
      </li>
    {/each}
  </ol>
  {#if fix.length > AT_ONCE}<p class="quiet">Start with these. {fix.length - AT_ONCE} more are marked above.</p>{/if}
  <p class="quiet">The app can mishear. Trust your teacher and your own ear over it.</p>
{/if}
{#if extras.length > 0}<p>Also heard: <span {lang}>{extras.map((each) => show(each)).join(', ')}</span></p>{/if}

<style>
  .line { display: flex; flex-wrap: wrap; gap: 0.35rem 0.2rem; margin: 1rem 0 0.5rem; padding: 0; list-style: none; font: 1.3rem/1.5 var(--script); }
  .line li { min-width: 2rem; padding: 0.15rem 0.35rem; border: 2px solid transparent; border-radius: 0.5rem; background: var(--raised); text-align: center; }
  /* After a word, not before one, so that a word on a new row starts at the edge. */
  .line .ends { margin-right: 0.6rem; }
  .line li > span { display: block; font: 0.8rem/1.1 var(--ui); color: var(--muted); }
  .line .practise { border-color: var(--accent); background: var(--accent-wash); font-weight: 600; }
  .line .practise > span { color: var(--accent); font-weight: 700; }
  .line .unclear { border: 2px dashed var(--muted); }
  .line .hidden { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; white-space: nowrap; }
  .quiet { color: var(--muted); }
  .fix { max-width: 40rem; margin: 1.25rem 0; padding: 0; list-style: none; }
  .fix li { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem 0; border-top: 1px solid var(--line); }
  .fix li:last-child { border-bottom: 1px solid var(--line); }
  .fix p { margin: 0; }
  .fix strong { font: 600 1.5rem/1.5 var(--script); color: var(--accent); }
  .fix b, .fix .word { font-family: var(--script); }
  .fix button { flex: none; }
</style>
