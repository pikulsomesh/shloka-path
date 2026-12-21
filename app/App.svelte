<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { prepareOffline, type OfflineState } from './lib/offline'
  import { parseRoute, type Page } from './lib/route'
  import Credits from './pages/Credits.svelte'
  import Status from './pages/Status.svelte'
  import Today from './pages/Today.svelte'

  const links: { page: Page; label: string }[] = [
    { page: 'today', label: 'Today' },
    { page: 'status', label: 'Progress' },
    { page: 'credits', label: 'Credits' },
  ]

  let route = $state(parseRoute(location.hash))
  let offline = $state<OfflineState>('preparing')
  let main: HTMLElement

  onMount(() => {
    prepareOffline((state) => (offline = state))
  })

  async function follow() {
    const before = route.page
    route = parseRoute(location.hash)
    if (route.page === before) return
    await tick()
    window.scrollTo(0, 0)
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

<main bind:this={main} tabindex="-1">
  {#if route.page === 'status'}
    <Status />
  {:else if route.page === 'credits'}
    <Credits />
  {:else}
    <Today {offline} />
  {/if}
</main>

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
  nav { display: flex; gap: 1.25rem; }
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
    padding: 1.75rem 1.25rem max(3rem, env(safe-area-inset-bottom));
    outline: none;
  }
</style>
