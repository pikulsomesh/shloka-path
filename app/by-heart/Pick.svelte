<script lang="ts">
  import { t } from '../lib/labels'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import MyBooks from '../library/MyBooks.svelte'
  import { findText, type Text } from '../lib/text'
  import { progress } from '../progress/progress.svelte'
  import { levelsOf, shortTitleOf, titleOf, versesIn } from '../progress/verses'
  import { isKnown, nextToLearn, toSayAgain } from './next'

  /** The text whose verses are listed. Without one, the reader's own books. */
  let { text }: { text?: Text } = $props()

  const last = $derived(text ?? findText(progress.text)!)
  const levels = $derived(levelsOf(last.id))
  const knownIn = (id: string) => versesIn(id).filter((verse) => isKnown(progress.done, verse)).length

  const again = $derived(text ? [] : toSayAgain(progress.dueVerses))
  const next = $derived(again[0] ?? versesIn(last.id).find((verse) => !isKnown(progress.done, verse)) ?? (text ? undefined : nextToLearn(progress.done)))
  const known = $derived(knownIn(last.id))
  const open = $derived(levels.find((level) => next && level.verses.includes(next))?.id)
</script>

{#if text}
  <p class="back"><a href="#/by-heart">Learn by heart</a></p>
  <h1>{text.title}</h1>
<LanguageTag language={text.language} />
{:else}
  <p class="back"><a href="#/practise">Practise</a></p>
  <h1>Learn by heart</h1>
  <p>Words disappear a few at a time, until you can say the whole verse. You judge how it went, and your voice is not recorded.</p>
{/if}
{#if next}
  <p><a class="progress-button main" href="#/by-heart/{next.id}">{again.length > 0 ? 'Say again' : known > 0 ? 'Continue' : 'Start'}: {text ? shortTitleOf(next) : titleOf(next)}</a></p>
{/if}
{#if last.kind !== 'prayers'}<p><a class="go" href="#/what-next/text/{last.id}">What comes next?</a></p>{/if}
{#if again.length > 1}
  <h2>Say again today</h2>
  <ul>
    {#each again as verse (verse.id)}<li><a class="row opens" href="#/by-heart/{verse.id}">{titleOf(verse)}</a></li>{/each}
  </ul>
{/if}

{#if text}
<p><a class="go" href="#/library/for=by-heart">Choose another book</a></p>
{#key text}
<section aria-label={text.title}>
{#each levels as level (level.id)}
  {const count = $derived(level.verses.filter((verse) => isKnown(progress.done, verse)).length)}
  <details open={level.id === open}>
    <summary>
      <h2>{level.short}</h2>
      <span class="count">{count} of {level.verses.length} by heart</span>
    </summary>
    <ul>
      {#each level.verses as verse (verse.id)}
        <li>
          <a class="row opens" href="#/by-heart/{verse.id}">
            <span>{shortTitleOf(verse)}</span>
            {#if isKnown(progress.done, verse)}<span class="count">By heart</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  </details>
{/each}
</section>
{/key}
{:else}
<MyBooks mode="by-heart" note={({ text }) => (text && knownIn(text.id) ? t`${knownIn(text.id)} by heart` : '')} />
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  details { border-top: 1px solid var(--line); max-width: 40rem; }
  details:last-of-type { border-bottom: 1px solid var(--line); }
  h2 { margin-bottom: 0.75rem; }
  summary { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 3.25rem; cursor: pointer; }
  section { margin-top: 1.5rem; }
  summary h2 { margin: 0; font-size: 1.15rem; }
  .count { color: var(--muted); font-size: 0.9rem; white-space: nowrap; }
  ul { list-style: none; margin: 0 0 0.75rem; padding: 0; max-width: 40rem; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 2.75rem; color: var(--ink); }
</style>
