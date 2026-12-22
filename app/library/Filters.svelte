<script lang="ts">
  import { t } from '../lib/labels'
  import { books } from './catalog'
  import { countIn, groups, options, type Group, type Mine, type View } from './filter'

  interface Props {
    view: View
    mine: Mine
    /** Turns one choice on or off. */
    ontoggle: (group: Group, choice: string) => void
  }
  let { view, mine, ontoggle }: Props = $props()
  const id = $props.id()

  // labels
  const titles: Record<Group, string> = {
    mine: 'Mine', kind: 'Kind', deity: 'Deity', language: 'Language of the text', sound: 'Chanting', meanings: 'Meanings in',
  }
  const isOn = (group: Group, choice: string) => (view.choices[group] as string[]).includes(choice)
  /** Something that no book has, such as a kind that is still to come, would only be in the way. */
  const shown = groups.map((group) => {
    const all = countIn(group, books, { choices: { mine: [], kind: [], deity: [], language: [], sound: [], meanings: [] }, order: 'first', query: '' }, { favourites: new Set(), opened: new Set() })
    return { group, choices: Object.entries(options[group]).filter(([choice]) => group === 'mine' || all.has(choice)) }
  })
</script>

{#each shown as { group, choices } (group)}
  {const counts = $derived(countIn(group, books, view, mine))}
  <fieldset>
    <legend>{t(titles[group])}</legend>
    {#each choices as [choice, label] (choice)}
      {const count = $derived(counts.get(choice) ?? 0)}
      <label class={{ empty: count === 0 }} for="{id}-{group}-{choice}">
        <input id="{id}-{group}-{choice}" type="checkbox" checked={isOn(group, choice)} onchange={() => ontoggle(group, choice)} />
        <span>{t(label)}</span>
        <span class="count">{count}</span>
      </label>
    {/each}
  </fieldset>
{/each}

<style>
  fieldset { min-width: 0; margin: 0 0 1rem; padding: 0; border: 0; }
  legend { padding: 0; font: 700 1.05rem/2 var(--verse); }
  label { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; line-height: 1.3; cursor: pointer; }
  input { flex: none; width: 1.2rem; height: 1.2rem; margin: 0; accent-color: var(--action); }
  .count { margin-left: auto; color: var(--muted); font-size: 0.9rem; font-variant-numeric: tabular-nums; }
  .empty { color: var(--muted); }
  /* A mouse needs less room than a finger, and more of the list then fits beside the books. */
  @media (pointer: fine) { label { min-height: 2rem; } }
</style>
