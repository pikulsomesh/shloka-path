<script lang="ts">
  import './buttons.css'
  import Check from '../chant-check/Check.svelte'
  import { ear } from '../chant-check/ear.svelte'
  import Books from './Books.svelte'
  import Lesson from './Lesson.svelte'
  import Levels from './Levels.svelte'
  import { noteVerse } from '../library/opened.svelte'
  import { findText } from '../lib/text'
  import { progress } from './progress.svelte'
  import Review from './Review.svelte'
  import { canCheck, lessonFor } from './verses'

  /** Nothing for the shelf, "text" and the id of a text for its levels, "review", or a verse id, which "check" can follow. */
  let { rest }: { rest: string[] } = $props()

  const verse = $derived(lessonFor(rest[0]))
  const text = $derived(rest[0] === 'text' ? findText(rest[1]) : undefined)

  $effect(() => noteVerse(verse))
</script>

{#if progress.state === 'loading'}
  <h1>Practise</h1>
{:else if rest[0] === 'review'}
  <Review />
{:else if verse && rest[1] === 'check' && canCheck(verse) && ear.possible}
  {#key verse}<Check {verse} />{/key}
{:else if verse}
  {#key verse}<Lesson {verse} />{/key}
{:else if text}
  <Levels {text} />
{:else}
  <Books />
{/if}
