<script lang="ts">
  import Choose from './Choose.svelte'
  import Counter from './Counter.svelte'

  /** Nothing, "count", or the verse and the name or line to repeat. */
  let { rest }: { rest: string[] } = $props()
</script>

{#if rest[0] === 'count'}
  <Counter />
{:else}
  <Choose key={rest.join('/')} />
{/if}
