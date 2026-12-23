<script lang="ts">
  import { gear } from '../lib/icons'
  import ShareLink from '../share/ShareLink.svelte'

  let { page }: { page: string } = $props()

  const links = [
    { page: 'about-app', label: 'About' },
    { page: 'help', label: 'Help' },
    { page: 'credits', label: 'Credits' },
  ]
</script>

<!-- On every page that has the menu. App.svelte adds the room for a menu along the bottom. -->
<footer class="site">
  <nav aria-label="About this app">
    <ShareLink plain label="Share the app" name="Shloka Path" hash="#/today" />
    {#each links as link (link.page)}
      <a href="#/{link.page}" aria-current={page === link.page ? 'page' : undefined}>{link.label}</a>
    {/each}
    <a class="settings" href="#/settings" aria-current={page === 'settings' ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={gear} /></svg>Settings</a>
  </nav>
</footer>

<style>
  footer { max-width: var(--page); margin: 0 auto; padding: 0 1.25rem 1.5rem; }
  nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 1.5rem; padding-top: 0.75rem; border-top: 1px solid var(--line); }
  a { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.75rem; color: var(--muted); }
  a[aria-current] { color: var(--accent); }
  /* Only where App.svelte leaves the gear out of the bar at the top. */
  .settings { display: none; }
  @media (max-width: 24.99rem) { .settings { display: inline-flex; } }
  svg { width: 1.1rem; height: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  @media (hover: hover) { a:hover { color: var(--accent); } }
</style>
