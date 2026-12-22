<script lang="ts">
  import type { Link } from './plugin'
  import { linksOn } from './plugins'

  /** "brief" puts the links in one row, for pages where something else matters more. */
  let { on, title, brief = false }: { on: Link['on']; title: string; brief?: boolean } = $props()
  const links = $derived(linksOn(on))
</script>

{#if links.length > 0 && brief}
  <nav aria-label={title}>
    {#each links as { href, label } (href)}<a class="chip" {href}>{label}</a>{/each}
  </nav>
{:else if links.length > 0}
  <h2>{title}</h2>
  <ul>
    {#each links as { href, label, about } (href)}
      <li class="opens"><a {href}>{label}</a> <span>{about}</span></li>
    {/each}
  </ul>
{/if}

<style>
  nav { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.75rem 0; }
  ul { list-style: none; max-width: 40rem; margin: 0.5rem 0 1rem; padding: 0; border-top: 1px solid var(--line); }
  li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.75rem; padding: 0.5rem 0; border-bottom: 1px solid var(--line); }
  li a { font-weight: 600; }
  span { color: var(--muted); }
</style>
