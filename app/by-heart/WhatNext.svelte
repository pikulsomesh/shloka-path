<script lang="ts">
  import '../progress/buttons.css'
  import { texts } from '../lib/text'
  import { progress } from '../progress/progress.svelte'
  import JoinExercise from './JoinExercise.svelte'
  import { joinAfter, textInUse } from './joins'
  import PickJoin from './PickJoin.svelte'

  /** Nothing or "text" and the id of a text for the list, or the id of the verse that ends. */
  let { rest }: { rest: string[] } = $props()

  const join = $derived(joinAfter(rest[0]))
  const textId = $derived(rest[0] === 'text' && texts.some((text) => text.id === rest[1]) ? rest[1]! : textInUse(progress.saved.events))

  /** The verse whose join was just saved, so that the page can say so on the next one. */
  let saved = $state<string>()
</script>

{#if progress.state === 'loading'}
  <h1>What comes next?</h1>
{:else if join}
  {#key join}<JoinExercise {join} saved={saved !== undefined && saved !== join.from.id} onsave={() => (saved = join.from.id)} />{/key}
{:else}
  <PickJoin {textId} />
{/if}
