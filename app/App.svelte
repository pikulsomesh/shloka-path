<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { prepareOffline, type OfflineState } from './lib/offline'
  import { pluginPages } from './lib/plugins'
  import { parseRoute } from './lib/route'
  import { saveSettings, settings } from './lib/settings.svelte'
  import UpdateNotice from './offline/UpdateNotice.svelte'
  import Credits from './pages/Credits.svelte'
  import Read from './pages/Read.svelte'
  import Settings from './pages/Settings.svelte'
  import Status from './pages/Status.svelte'
  import Today from './pages/Today.svelte'

  const links = [
    { page: 'today', label: 'Today', order: 10 },
    { page: 'read', label: 'Read', order: 20 },
    { page: 'settings', label: 'Settings', order: 90 },
    ...pluginPages.flatMap(({ route, nav }) => (nav ? [{ page: route, ...nav }] : [])),
  ].sort((a, b) => a.order - b.order)
  const pages = ['today', 'read', 'settings', 'status', 'credits', ...pluginPages.map((page) => page.route)]

  let route = $state(parseRoute(location.hash, pages))
  let offline = $state<OfflineState>('preparing')
  let main: HTMLElement
  const Plugin = $derived(pluginPages.find((page) => page.route === route.page)?.component)

  onMount(() => {
    history.scrollRestoration = 'manual'
    prepareOffline((state) => (offline = state))
  })

  const scale = { small: 0.85, medium: 1, large: 1.2, huge: 1.5 }

  $effect(() => {
    const root = document.documentElement
    if (settings.theme === 'auto') delete root.dataset.theme
    else root.dataset.theme = settings.theme
    root.style.setProperty('--scale', String(scale[settings.size]))
    saveSettings()
  })

  async function follow() {
    const before = route.page
    route = parseRoute(location.hash, pages)
    if (route.page === before) return
    window.scrollTo(0, 0) // First, so that a page can then move to its own place.
    await tick()
    main.focus({ preventScroll: true })
  }
</script>

<svelte:window onhashchange={follow} />

<header>
  <a class="name" href="#/today">Shloka Path</a>
  <nav aria-label="Main">
    {#each links as link (link.page)}
      <a href="#/{link.page}" aria-current={route.page === link.page ? 'page' : undefined}>{link.label}</a>
    {/each}
  </nav>
</header>
<UpdateNotice />

<main bind:this={main} tabindex="-1">
  {#if Plugin}
    <Plugin rest={route.rest} />
  {:else if route.page === 'read'}
    <Read rest={route.rest} />
  {:else if route.page === 'settings'}
    <Settings />
  {:else if route.page === 'status'}
    <Status />
  {:else if route.page === 'credits'}
    <Credits />
  {:else}
    <Today {offline} />
  {/if}
</main>

<footer>
  <a href="#/status">Progress</a>
  <a href="#/credits">Credits</a>
</footer>

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 1.5rem;
    max-width: 60rem;
    margin: 0 auto;
    padding: max(0.5rem, env(safe-area-inset-top)) 1.25rem 0;
  }
  .name {
    font: 700 1.25rem/2.75rem var(--verse);
    color: var(--ink);
    text-decoration: none;
  }
  nav { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
  nav a {
    line-height: 2.75rem;
    color: var(--muted);
    text-decoration: none;
    border-bottom: 2px solid transparent;
  }
  nav a[aria-current] { color: var(--ink); border-color: var(--mark); }
  main {
    max-width: 60rem;
    margin: 0 auto;
    padding: 1.75rem 1.25rem 2rem;
    outline: none;
  }
  footer {
    display: flex;
    gap: 1.5rem;
    max-width: 60rem;
    margin: 0 auto;
    padding: 0 1.25rem max(1.5rem, env(safe-area-inset-bottom));
  }
  footer a { line-height: 2.75rem; color: var(--muted); }
</style>
