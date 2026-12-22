<script lang="ts">
  import '../progress/buttons.css'
  import { noteVerse } from '../lib/shelf.svelte'
  import { progress } from '../progress/progress.svelte'
  import { lessonFor } from '../progress/verses'
  import Exercise from './Exercise.svelte'
  import Pick from './Pick.svelte'

  /** Nothing for the list of verses, "text" and the id of a text for its verses, or a verse id. */
  let { rest }: { rest: string[] } = $props()

  const verse = $derived(lessonFor(rest[0]))

  $effect(() => noteVerse(verse))
</script>

{#if progress.state === 'loading'}
  <h1>Learn by heart</h1>
{:else if verse}
  {#key verse}<Exercise {verse} />{/key}
{:else}
  <Pick textId={rest[0] === 'text' ? rest[1] : undefined} />
{/if}
