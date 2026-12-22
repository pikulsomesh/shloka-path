<script lang="ts">
  import type { Meaning, Verse } from '../../content/types'
  import { isApproved } from './approved'

  /** Says who wrote a meaning, and that nobody has checked it until somebody has. */
  let { id, meaning, verse }: { id: string; meaning: Meaning; verse?: Verse } = $props()
</script>

{#snippet unreviewed()}<a class="unreviewed" href="#/help/unreviewed">Unreviewed.</a>{/snippet}

Written by Claude. {#await isApproved(id, meaning, verse)}{@render unreviewed()}{:then approved}{#if approved}Checked by a person.{:else}{@render unreviewed()}{/if}{:catch}{@render unreviewed()}{/await}
