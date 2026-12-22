<script lang="ts">
  import './buttons.css'
  import Lesson from './Lesson.svelte'
  import Levels from './Levels.svelte'
  import { noteVerse } from '../lib/shelf.svelte'
  import { progress } from './progress.svelte'
  import Review from './Review.svelte'
  import { lessonFor } from './verses'

  /** Nothing for the levels, "text" and the id of a text for its levels, "review", or a verse id. */
  let { rest }: { rest: string[] } = $props()

  const verse = $derived(lessonFor(rest[0]))

  $effect(() => noteVerse(verse))
</script>

{#if progress.state === 'loading'}
  <h1>Practise</h1>
{:else if rest[0] === 'review'}
  <Review />
{:else if verse}
  {#key verse}<Lesson {verse} />{/key}
{:else}
  <Levels textId={rest[0] === 'text' ? rest[1] : undefined} />
{/if}
