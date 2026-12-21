<script lang="ts">
  import { writeDate, type Ekadashi } from './calendar'

  let { date, style = 'long' }: { date: Ekadashi; style?: 'long' | 'short' } = $props()
</script>

{#if date.smarta === date.vaishnava}
  <p>{writeDate(date.smarta, style)}</p>
{:else}
  <p>Smarta: {writeDate(date.smarta, style)}<br />Vaishnava: {writeDate(date.vaishnava, style)}</p>
{/if}

<style>
  p { margin: 0.25rem 0; }
</style>
