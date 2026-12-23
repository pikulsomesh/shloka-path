<script lang="ts">
  import { playerSession, texts } from './session.svelte'
  import { catalog } from './source'

  /** The line on Home's Listen card: what Listen plays, or the verse where the person stopped. */
  const session = playerSession()
  const { player } = session
  const text = texts[0]
  const items = catalog.items.filter((item) => item.verse.text.id === text?.id && item.lines.length > 0)
  const place = $derived(items.findIndex((item) => item.verse.id === session.preferences.places[text?.id ?? '']))
  const at = $derived(player.active ? player.item : place > 0 ? items[place] : undefined)
</script>

{#if at}{at.verse.section}, {at.verse.label}{:else}{text?.title}, from beginning to end{/if}
