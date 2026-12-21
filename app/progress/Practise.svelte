<script lang="ts">
  import './buttons.css'
  import Lesson from './Lesson.svelte'
  import Levels from './Levels.svelte'
  import { progress } from './progress.svelte'
  import Review from './Review.svelte'
  import { lessonFor } from './verses'

  /** Nothing for the levels, "review", or a verse id. */
  let { rest }: { rest: string[] } = $props()

  const verse = $derived(lessonFor(rest[0]))
</script>

{#if progress.state === 'loading'}
  <h1>Practise</h1>
{:else if rest[0] === 'review'}
  <Review />
{:else if verse}
  {#key verse}<Lesson {verse} />{/key}
{:else}
  <Levels />
{/if}
