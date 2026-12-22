<script lang="ts">
  import Choose from './Choose.svelte'
  import Counter from './Counter.svelte'
  import Silence from './Silence.svelte'
  import Sit from './Sit.svelte'

  /** Nothing, "count", "sit", "sit/now", or the verse and the name or line to repeat. */
  let { rest }: { rest: string[] } = $props()
</script>

{#if rest[0] === 'count'}
  <Counter />
{:else if rest[0] === 'sit'}
  {#if rest[1] === 'now'}<Silence />{:else}<Sit />{/if}
{:else}
  <Choose key={rest.join('/')} />
{/if}
