<script lang="ts">
  import type { Link } from './plugin'
  import { linksOn } from './plugins'

  let { on, title }: { on: Link['on']; title: string } = $props()
  const links = $derived(linksOn(on))
</script>

{#if links.length > 0}
  <h2>{title}</h2>
  <ul>
    {#each links as { href, label, about } (href)}
      <li><a {href}>{label}</a> <span>{about}</span></li>
    {/each}
  </ul>
{/if}

<style>
  ul { list-style: none; margin: 0.5rem 0 1rem; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.75rem; }
  a { line-height: 2.75rem; }
  span { color: var(--muted); }
</style>
