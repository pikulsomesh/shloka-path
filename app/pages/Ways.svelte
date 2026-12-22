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
      <a class="card" href="#/{route}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconOf(route)} /></svg>
        <strong>{label}</strong>
        <span>{about}</span>
      </a>
    {/if}
  {/each}
</nav>

<style>
  nav { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 0.75rem; margin: 0 0 1.25rem; }
  nav :global(.card) { margin: 0; }
  a { display: grid; grid-template-columns: auto 1fr; align-content: center; align-items: center; gap: 0 1rem; color: var(--ink); text-decoration: none; }
  svg { grid-row: span 2; width: 1.75rem; fill: none; stroke: var(--accent); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  strong { font: 700 1.2rem/1.4 var(--verse); }
  span { color: var(--muted); }
  @media (hover: hover) { a:hover { border-color: var(--accent); } }
</style>
