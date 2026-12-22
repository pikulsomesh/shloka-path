<script lang="ts">
  import { t } from '../lib/labels'
  import { texts } from '../lib/text'
  import { progress } from '../progress/progress.svelte'
  import { dueJoins, joinStates } from '../progress/schedule'
  import { titleOf } from '../progress/verses'
  import { joinAfter, joinLevels, nextJoin } from './joins'
  import { isKnown } from './next'

  let { textId }: { textId: string } = $props()

  const id = $props.id()
  const levels = $derived(joinLevels(textId))
  const tried = $derived(joinStates(progress.saved.events))
  const again = $derived(dueJoins(progress.saved.events, progress.today).flatMap((after) => joinAfter(after) ?? []))
  const next = $derived(again[0] ?? nextJoin(textId, tried, (verse) => isKnown(progress.done, verse)))
  const open = $derived(levels.find(({ joins }) => next && joins.includes(next))?.level.id)
  const begun = $derived(levels.some(({ joins }) => joins.some(({ from }) => tried.has(from.id))))

  const label = $derived.by(() => {
    if (!next) return ''
    const verse = titleOf(next.from)
    return again.length > 0 ? t`Say again: after ${verse}` : begun ? t`Continue: after ${verse}` : t`Start: after ${verse}`
  })
</script>

<p class="back"><a href="#/by-heart">Learn by heart</a></p>
<h1>What comes next?</h1>
<p>You see how a verse ends, and say how the next one begins. The ones you miss come back the next day. You judge how it went, and your voice is not recorded.</p>
{#if next}<p><a class="progress-button main" href="#/what-next/{next.from.id}">{label}</a></p>{/if}
{#if again.length > 1}<p>{again.length} to say again today.</p>{/if}

<h2>Choose a place</h2>
<label for="{id}-text">Text</label>
<select id="{id}-text" value={textId} onchange={(event) => (location.hash = `#/what-next/text/${event.currentTarget.value}`)}>
  {#each texts as text (text.id)}<option value={text.id}>{text.title}</option>{/each}
</select>
{#each levels as { level, joins } (level.id)}
  <details open={level.id === open}>
    <summary>
      <h3>{level.short}</h3>
      <span class="state">{joins.filter(({ from }) => tried.has(from.id)).length} of {joins.length} tried</span>
    </summary>
    <ul>
      {#each joins as join (join.from.id)}
        <li>
          <a class="row" href="#/what-next/{join.from.id}">
            <span>After {titleOf(join.from)}</span>
            {#if again.includes(join)}<span class="state">Say again</span>{:else if tried.has(join.from.id)}<span class="state">Tried</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  </details>
{/each}

<style>
  .back { margin: 0 0 0.25rem; }
  h2 { margin-bottom: 0.75rem; }
  label { display: block; margin-bottom: 0.4rem; }
  select { width: 100%; max-width: 40rem; min-height: 2.75rem; margin-bottom: 1.25rem; padding: 0.5rem 0.75rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); font: inherit; }
  details { border-top: 1px solid var(--line); max-width: 40rem; }
  details:last-of-type { border-bottom: 1px solid var(--line); }
  summary { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 3.25rem; cursor: pointer; }
  h3 { margin: 0; font-size: 1.15rem; }
  .state { color: var(--muted); font-size: 0.9rem; white-space: nowrap; }
  ul { list-style: none; margin: 0 0 0.75rem; padding: 0; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 2.75rem; color: var(--ink); text-decoration: none; }
</style>
