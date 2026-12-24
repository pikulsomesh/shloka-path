<script lang="ts">
  import { t } from '../lib/labels'
  import MoreLinks from '../lib/MoreLinks.svelte'
  import MyBooks from '../library/MyBooks.svelte'
  import { progress } from './progress.svelte'
  import CheckLink from '../chant-check/CheckLink.svelte'
  import { ear } from '../chant-check/ear.svelte'
  import { canCheck, doneIn, nextLessonIn, titleOf, versesIn } from './verses'

  const started = $derived(progress.done.size > 0)
  const next = $derived(nextLessonIn(progress.text, progress.done))

  /** Said beside each text that was begun. */
  function howFar(id: string): string {
    const count = doneIn(id, progress.done)
    return count ? t`${count} of ${versesIn(id).length} done` : ''
  }
</script>

<h1>Practise</h1>
{#if next}
  <p><a class="progress-button main" href="#/practise/{next.verse.id}">{started ? 'Continue' : 'Start learning'}: {titleOf(next.verse)}</a></p>
{/if}
{#if next && canCheck(next.verse)}<CheckLink verse={next.verse.id} />{/if}
{#if progress.due.length > 0}
  <p><a class="progress-button" href="#/practise/review">Review {progress.due.length} {progress.due.length === 1 ? 'word' : 'words'}</a></p>
{/if}
{#if started}
  <p><a class="go" href="#/progress">How far you have come</a></p>
{:else}
  <p>Each verse has four steps: hear it, say it in pieces, say whole lines, then recite from memory. {ear.possible ? 'Rate each try yourself, or let the app listen.' : 'You rate each try yourself.'}</p>
{/if}
<MyBooks mode="practise" note={({ text }) => (text ? howFar(text.id) : '')} />
<MoreLinks on="practise" title="More to practise" brief />
