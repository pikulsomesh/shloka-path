<script lang="ts">
  import { book } from '../lib/icons'
  import { pluginPages } from '../lib/plugins'
  import ListenCard from '../player/ListenCard.svelte'
  import { catalog } from '../player/source'

  const iconOf = (page: string) => pluginPages.find(({ route }) => route === page)?.nav?.icon ?? book

  /** Each works by itself: nobody has to read to listen, or practise to read. */
  const ways = [
    { route: 'read', label: 'Read', about: 'Every verse in easy pieces, with its meaning' },
    { route: 'listen', label: 'Listen', about: 'The chanting is still being made. Hear how it will play' },
    { route: 'practise', label: 'Practise', about: 'Learn a verse by heart, step by step' },
  ]
</script>

<nav aria-label="Ways to begin">
  {#each ways as { route, label, about } (route)}
    {#if route === 'listen' && !catalog.placeholder}
      <ListenCard />
    {:else}
      <a class="card opens" href="#/{route}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconOf(route)} /></svg>
        <strong>{label}</strong>
        <span>{about}</span>
      </a>
    {/if}
  {/each}
</nav>

<style>
  nav { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 0.75rem; margin: 0 0 1.25rem; }
  /* Listen is a card of its own, app/player/ListenCard.svelte. These rules reach it too, so that the three are one set.
     The titles start at one height, however long the lines below them are. */
  nav :global(.card) { display: grid; grid-template: auto 1fr / 1.75rem 1fr; align-items: start; gap: 0 1rem; margin: 0; color: var(--ink); }
  nav :global(.card > :first-child) { grid-row: span 2; align-self: center; }
  nav :global(strong) { display: block; font: 700 1.2rem/1.4 var(--verse); }
  nav :global(.card > span) { color: var(--muted); }
  svg { width: 1.75rem; fill: none; stroke: var(--accent); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  @media (hover: hover) { nav :global(.card:hover) { border-color: var(--accent); } }
</style>
