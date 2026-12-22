<script lang="ts">
  import { onMount, tick } from 'svelte'
  import Lotus from './lib/Lotus.svelte'
  import LanguageButton from './lib/LanguageButton.svelte'
  import ScriptButton from './lib/ScriptButton.svelte'
  import ThemeButton from './lib/ThemeButton.svelte'
  import { prepareOffline, type OfflineState } from './lib/offline'
  import { fetchVerses } from './lib/chapters'
  import { book, gear } from './lib/icons'
  import { isFind } from './lib/keys'
  import { bars, fetchPage, fetchPages, pageAt, pluginPages } from './lib/plugins'
  import { findText, textAt } from './lib/text'
  import { followLaunches } from './lib/launch'
  import { parseRoute } from './lib/route'
  import { saveScriptFont, useScriptFont } from './lib/script-fonts'
  import { saveSettings, settings } from './lib/settings.svelte'
  import FromLink from './share/FromLink.svelte'
  import Footer from './pages/Footer.svelte'
  import AccountButton from './sync/AccountButton.svelte'
  import { syncEnabled } from './sync/config'
  import UpdateNotice from './offline/UpdateNotice.svelte'
  import Credits from './pages/Credits.svelte'
  import { versesFor } from './reader/chapter'
  import Read from './pages/Read.svelte'
  import Settings from './pages/Settings.svelte'
  import Status from './pages/Status.svelte'
  import Today from './pages/Today.svelte'

  const links = [
    { page: 'today', label: 'Home', order: 10, icon: 'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z' },
    { page: 'read', label: 'Read', order: 20, icon: book },
    ...pluginPages.flatMap(({ route, nav }) => (nav ? [{ page: route, ...nav }] : [])),
  ].sort((a, b) => a.order - b.order)
  const pages = ['today', 'read', 'settings', 'status', 'credits', ...pluginPages.map((page) => page.route)]

  const first = parseRoute(location.hash, pages)
  let route = $state(first)
  /** What to say while a page or its words are on their way. The page before it stays in sight. */
  let fetching = $state<'slow' | 'failed' | ''>('')
  /** What the page of an address shows, where that is not here yet. */
  function partsFor(next: typeof first): Promise<unknown> | undefined {
    const needs = pluginPages.find((page) => page.route === next.page)?.needs?.(next.rest) ?? []
    const page = fetchPage(next.page)
    const words = fetchVerses([...versesFor(next), ...needs.flatMap((id) => findText(id)?.verses.map((verse) => verse.id) ?? [])])
    return page && words ? Promise.all([page, words]) : (page ?? words)
  }
  const firstParts = partsFor(first)
  let open = $state(!firstParts)
  let offline = $state<OfflineState>('preparing')
  let main: HTMLElement
  const plugin = $derived(pluginPages.find((page) => page.route === route.page))
  // An open page is always here, so this follows the route alone.
  const Plugin = $derived(open ? pageAt(route.page) : undefined)
  const quiet = $derived(route.page === 'read' ? settings.pages !== 'scroll' && !!textAt(route.rest) : (plugin?.quiet?.(route.rest) ?? false))
  const lit = $derived(plugin?.parent ?? route.page)

  /** Waits for a page or its words. False when they did not come, or when the reader has gone elsewhere in the meantime. */
  async function arrival(parts: Promise<unknown>): Promise<boolean> {
    const { hash } = location
    const patience = setTimeout(() => location.hash === hash && (fetching = 'slow'), 400)
    const arrived = await parts.then(() => true, () => false)
    clearTimeout(patience)
    if (location.hash !== hash) return false
    fetching = arrived ? '' : 'failed'
    return (open = arrived)
  }

  onMount(() => {
    history.scrollRestoration = 'manual'
    if (firstParts) void arrival(firstParts).then(tick).then(nameWindow)
    else nameWindow()
    followLaunches()
    void prepareOffline((state) => (offline = state)).then(fetchPages).catch(() => {}) // A page that did not come is fetched when somebody goes there.
  })

  const papers = { light: '#fff8f1', dark: '#1a110d' }
  const scale = { small: 0.85, medium: 1, large: 1.2, huge: 1.5 }

  $effect(() => {
    const root = document.documentElement
    if (settings.theme === 'auto') delete root.dataset.theme
    else root.dataset.theme = settings.theme
    root.dataset.script = settings.script
    root.style.setProperty('--scale', String(scale[settings.size]))
    // The browser colours its bar, or the title bar of the installed app, to match.
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')) {
      const theme = settings.theme === 'auto' ? (meta.media.includes('dark') ? 'dark' : 'light') : settings.theme
      meta.content = papers[theme]
    }
    saveSettings()
  })

  // Before the page is drawn, so that whoever waits for the typefaces waits for this one too.
  const inUse = $derived([settings.script, settings.second].filter((script) => script !== 'none'))
  $effect.pre(() => inUse.forEach(useScriptFont))
  $effect(() => {
    if (offline === 'ready') inUse.forEach(saveScriptFont)
  })

  const appTitle = document.title

  /** Names the page for screen readers, tabs and history. */
  function nameWindow() {
    const heading = main.querySelector('h1')?.textContent?.trim()
    document.title = heading ? `${heading} · ${appTitle}` : appTitle
  }

  async function follow() {
    const next = parseRoute(location.hash, pages)
    const parts = partsFor(next)
    // Without anything to wait for there is no pause at all, because pages count on that.
    if (parts && !(await arrival(parts))) return
    open = true
    fetching = ''
    const before = route.page
    route = next
    if (route.page === before) {
      // The shelf and a chosen text open at the top. A verse, or a place kept for Back, is found by the page itself.
      if ((!route.rest.length || route.rest[0] === 'text') && !history.state?.place) window.scrollTo(0, 0)
      return tick().then(nameWindow)
    }
    window.scrollTo(0, 0) // First, so that a page can then move to its own place.
    await tick()
    nameWindow()
    main.focus({ preventScroll: true })
  }

  /** Goes to the search field from any page that shows the menu. */
  async function find(event: KeyboardEvent) {
    if (!isFind(event) || quiet) return
    event.preventDefault()
    if (route.page !== 'read') {
      location.hash = '#/read'
      await new Promise((moved) => addEventListener('hashchange', moved, { once: true }))
      await tick()
      await tick()
    }
    document.getElementById('find')?.focus()
  }
</script>

<svelte:window onhashchange={follow} onkeydown={find} />

<!-- A button, because a link to #main would be read as a page address. -->
<button type="button" class="skip" onclick={() => main.focus()}>Skip to the page</button>

{#if !quiet}
  <header>
    <a class="name" href="#/today"><Lotus />Shloka Path</a>
    <nav class="menu" aria-label="Main">
      {#each links as link (link.page)}
        <a href="#/{link.page}" aria-current={lit === link.page ? (route.page === link.page ? 'page' : 'true') : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={link.icon} /></svg>
          {link.label}
        </a>
      {/each}
    </nav>
    <div class="tools">
      <LanguageButton named />
      <ScriptButton named />
      <ThemeButton />
      <a class="settings" href="#/settings" aria-label="Settings" title="Settings" aria-current={route.page === 'settings' ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={gear} /></svg>
      </a>
      {#if syncEnabled}<AccountButton />{/if}
    </div>
  </header>
{/if}
<!-- Always here, so that no release is missed, but out of sight during a full reading or a drive. -->
<div hidden={quiet}><UpdateNotice /></div>
<FromLink alone={quiet} />

<main bind:this={main} tabindex="-1" class={{ quiet }}>
  {#if fetching === 'slow'}<p role="status">Opening…</p>{/if}
  {#if fetching === 'failed'}
    <!-- Some browsers remember that a file failed until the page is loaded again. -->
    <p role="alert">This page could not be fetched. Check your connection. <button type="button" onclick={() => location.reload()}>Try again</button></p>
  {:else if !open}
    <!-- Nothing yet: the page is on its way. -->
  {:else if Plugin}
    <Plugin rest={route.rest} />
  {:else if route.page === 'read'}
    <Read rest={route.rest} />
  {:else if route.page === 'settings'}
    <Settings rest={route.rest} />
  {:else if route.page === 'status'}
    <Status />
  {:else if route.page === 'credits'}
    <Credits />
  {:else}
    <Today {offline} />
  {/if}
</main>

{#if !quiet}
  <Footer page={route.page} />
  {#each bars.filter(({ hideOn }) => !hideOn.includes(route.page)) as { component: Bar }, i (i)}
    <div class="bar"><Bar /></div>
  {/each}
{/if}

<style>
  .skip { position: absolute; top: 0; left: 0; z-index: 20; padding: 0.75rem 1.25rem; border: 0; background: var(--action); color: var(--on-action); }
  .skip:not(:focus) { clip-path: inset(50%); width: 1px; height: 1px; padding: 0; overflow: hidden; }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 1.5rem;
    max-width: var(--page);
    margin: 0 auto;
    padding: max(0.5rem, var(--above)) 1.25rem 0;
  }
  header a { line-height: 2.75rem; color: var(--muted); }
  header .name { font: 700 1.25rem/2.75rem var(--verse); color: var(--ink); display: flex; align-items: center; gap: 0.5rem; white-space: nowrap; }
  .name > :global(svg) { width: 1.6rem; height: 1.6rem; color: var(--accent); }
  header a[aria-current] { color: var(--accent); }
  nav { display: flex; gap: 0 0.25rem; }
  nav a { display: flex; align-items: center; gap: 0.4rem; padding: 0 0.7rem; border-radius: 1.4rem; white-space: nowrap; }
  nav a[aria-current] { background: var(--accent-wash); }
  nav svg, .settings svg { width: 1.25rem; height: 1.25rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  /* Everything that is not a place to go stands together at the far end. */
  .tools { display: flex; align-items: center; margin-left: auto; }
  .tools > :global(.language), .tools > :global(.script) { padding: 0 0.5rem; color: var(--muted); }
  .tools > :global(.account) { margin-left: 0.5rem; }
  .settings { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; }
  main {
    max-width: var(--page);
    margin: 0 auto;
    padding: 1.25rem 1.25rem 2.5rem;
    outline: none;
  }
  main.quiet { padding-top: max(0.75rem, var(--above)); }
  .bar { --under: env(safe-area-inset-bottom, 0px); position: sticky; bottom: 0; z-index: 5; }

  /* On a phone the row keeps room to spare, or it would take a second row, and push the page down, until our own
     letters arrive: the device's letters can be a quarter wider. */
  @media (max-width: 29.99rem) {
    header { column-gap: 0.25rem; padding-inline: 1rem; }
    header .name { font-size: 1.1rem; }
    .name > :global(svg) { display: none; }
    .tools > :global(.language), .tools > :global(.script) { min-width: 2.4rem; padding: 0; }
    .tools > :global(button.theme), .settings { width: 2.25rem; min-width: 2.25rem; }
    .tools > :global(.account) { margin-left: 0.25rem; }
  }
  /* The gear gives way first, because Settings is at the foot of every page too. */
  @media (max-width: 24.99rem) {
    .settings { display: none; }
  }
  /* The smallest phones. */
  @media (max-width: 22.49rem) {
    header { column-gap: 0; padding-inline: 0.75rem; }
    header .name { font-size: 0.95rem; }
    .tools > :global(*) { width: 2.1rem; min-width: 2.1rem; }
    .tools > :global(.account) { width: auto; margin-left: 0; }
    .tools :global(.pill) { padding: 0 0.6rem; font-size: 0.9rem; }
  }
  @media print {
    header, .bar, :global(footer.site) { display: none; }
  }
  @media (max-width: 47.99rem) {
    /* Within reach of the thumb. It wraps onto two rows when the letters are very large. */
    nav {
      position: fixed;
      /* Its height never changes. It slides down by the room that is not needed at the moment. */
      inset: auto 0 calc(env(safe-area-inset-bottom, 0px) - var(--below));
      z-index: 5;
      flex-wrap: wrap;
      gap: 0;
      padding: 0 0.25rem var(--below);
      background: var(--raised);
      border-top: 1px solid var(--line);
    }
    nav a {
      flex: 1 0 auto;
      flex-direction: column;
      justify-content: center;
      gap: 0.15rem;
      min-height: 3.5rem;
      padding: 0 0.25rem;
     
      font-size: 0.8rem;
      line-height: 1.2;
    }
    nav svg { box-sizing: content-box; padding: 0.2rem 1rem; border-radius: 1rem; }
    nav a[aria-current] { background: none; font-weight: 600; }
    nav a[aria-current] svg { background: var(--accent-wash); }
    :global(footer.site) { padding-bottom: calc(5rem + var(--below)); }
    .bar {
      --under: 0px;
      position: fixed;
      inset: auto env(safe-area-inset-right, 0px) calc(3.5rem + 1px + env(safe-area-inset-bottom, 0px)) env(safe-area-inset-left, 0px);
    }
  }
  /* On a short screen, such as a phone on its side, the menu scrolls away and leaves the room to the text. */
  @media (max-width: 47.99rem) and (max-height: 24rem) {
    nav { position: static; width: 100%; padding-bottom: 0; }
    :global(footer.site) { padding-bottom: 1.5rem; }
    .bar { --under: env(safe-area-inset-bottom, 0px); bottom: 0; }
  }
  /* Keeps everything on one row of a narrow window. The words of the menu are enough there. */
  @media (min-width: 48rem) and (max-width: 71.99rem) {
    header { column-gap: 0.75rem; }
    nav { column-gap: 0; }
    nav a { padding: 0 0.5rem; }
    nav svg { display: none; }
    .tools :global(.name) { display: none; }
  }
  @media (min-width: 48rem) and (max-width: 57.99rem) {
    .name > :global(svg) { display: none; }
    .tools > :global(*) { min-width: 2.25rem; }
    .tools > :global(.language), .tools > :global(.script) { padding: 0; }
    .settings { width: 2.25rem; }
  }
  /* On a tablet the menu stays near the hands: along the bottom when it is held upright, at the left when sideways.
     docs/devices/tablets.md says why these widths. */
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) and (orientation: portrait) {
    nav { position: fixed; inset: auto 0 0; z-index: 5; flex-wrap: nowrap; justify-content: center; gap: 0 0.5rem; padding: 0 0.5rem env(safe-area-inset-bottom); background: var(--raised); border-top: 1px solid var(--line); }
    nav a { flex: 0 1 9rem; flex-direction: row; justify-content: center; gap: 0.5rem; min-height: 3.5rem; font-size: 1rem; }
    nav svg { display: block; padding: 0; }
    nav a[aria-current] { background: none; font-weight: 600; }
    nav a[aria-current] svg { background: none; }
    :global(footer.site) { padding-bottom: calc(5rem + env(safe-area-inset-bottom)); }
    .bar { position: fixed; inset: auto 0 calc(3.5rem + 1px + env(safe-area-inset-bottom)); }
    :global(:root) { --menu-foot: calc(3.5rem + 1px + env(safe-area-inset-bottom)); scroll-padding-bottom: calc(var(--menu-foot) + 1rem); }
  }
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) and (orientation: landscape) {
    nav { position: fixed; inset: 0 auto 0 0; z-index: 5; flex-direction: column; justify-content: center; gap: 0.5rem; width: calc(5.5rem + env(safe-area-inset-left)); padding-left: env(safe-area-inset-left); background: var(--raised); border-right: 1px solid var(--line); }
    nav a { flex-direction: column; justify-content: center; gap: 0.15rem; min-height: 4rem; font-size: 0.85rem; line-height: 1.2; }
    nav svg { display: block; box-sizing: content-box; padding: 0.2rem 1rem; border-radius: 1rem; }
    nav a[aria-current] { background: none; font-weight: 600; }
    nav a[aria-current] svg { background: var(--accent-wash); }
    :global(:root) { --menu-side: calc(5.5rem + env(safe-area-inset-left)); }
    /* The full reading and Drive have no menu, so they keep the whole width. */
    :global(body:has(nav.menu)) { padding-left: var(--menu-side); }
  }
</style>
