<script lang="ts" generics="T extends { id: string }">
  import { onMount, tick, untrack, type Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import AaButton from '../lib/AaButton.svelte'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import { arrow } from '../lib/keys'
  import { bars } from '../lib/plugins'
  import { settings } from '../lib/settings.svelte'
  import ShareLink from '../share/ShareLink.svelte'
  import { howManyFit } from './fit'
  import PageChoice from './PageChoice.svelte'
  import { direction } from './swipe'

  /**
   * Reads a text like a book: one page on the screen at a time, with Back and Next. The page hides the menu, so it has
   * its own way out. It draws only what is on the page, so a long book costs no more than a short one.
   */
  interface Props {
    title: string
    items: T[]
    /** The first item on the page. Set `start` to go somewhere else. */
    start: number
    item: Snippet<[item: T, alone: boolean, first: boolean]>
    /** Where the page is in the text, such as "Verse 43 of 107". */
    place: (first: T, last: T) => string
    onturn: (first: T) => void
    /** Where Close leads. */
    close: string
    /** The page where any verse can be chosen. */
    list: string
    /** How the verses are written. It stands above them, because a reader who is stuck on a word looks there and not behind the gear. */
    views?: Snippet
    /** More choices for the panel behind the gear. */
    choices?: Snippet
    /** In place of the choice of script, for a book that has its own. */
    letters?: boolean
    /** Off for a book in another language, where the choices about Sanskrit spelling change nothing. */
    sanskrit?: boolean
    /** Below the row at the top. */
    notice?: Snippet
    /** In place of Next on the last page. */
    finish: Snippet
    /** Below the last verse. */
    after?: Snippet
    /** Anything that changes the height of an item once it is drawn, besides the display choices. */
    redraw?: unknown
  }
  let { title, items, start, item, place, onturn, close, list, views, choices, letters = true, sanskrit = true, notice, finish, after, redraw }: Props = $props()

  /** More than any screen holds. */
  const MOST = 24

  // Not at the first item, which would then be drawn, and its chapter fetched, for nothing.
  let from = $state(untrack(() => start))
  let to = $state(untrack(() => start + 1))
  let head: HTMLElement
  let foot: HTMLElement
  let page: HTMLElement
  let above = $state<HTMLElement>()
  let touch: Touch | null = null

  const shown = $derived(items.slice(from, to))
  const alone = $derived(settings.pages !== 'fit')
  /** Whoever asked for as many verses as fit gets them: on a low screen the choice above them would cost a verse, so it is behind the gear. */
  const low = new MediaQuery('(max-height: 45rem)')
  const tight = $derived(!alone && low.current)

  /** Draws a page that starts, or ends, with this item. It is measured before the browser paints it. */
  async function lay(index: number, anchor: 'start' | 'end' = 'start') {
    index = Math.max(0, Math.min(index, items.length - 1))
    if (alone) {
      from = index
      to = index + 1
      return
    }
    from = anchor === 'start' ? index : Math.max(0, index + 1 - MOST)
    to = anchor === 'start' ? Math.min(items.length, index + MOST) : index + 1
    await tick()
    if (!page) return
    const drawn = [...page.children].slice(0, to - from)
    const heights = drawn.map((child) => child.getBoundingClientRect().height)
    const end = page.lastElementChild
    /** What stands below the last verse of all, with the space around it. */
    const below = to >= items.length && end && end !== drawn.at(-1) ? end.getBoundingClientRect().bottom + parseFloat(getComputedStyle(end).marginBottom) - drawn.at(-1)!.getBoundingClientRect().bottom : 0
    // Unlike the height of the window, this one stays the same while a phone's address bar slides away.
    const style = getComputedStyle(page)
    const room = document.documentElement.clientHeight - head.offsetHeight - (above?.offsetHeight ?? 0) - foot.offsetHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
    let count = howManyFit(heights, anchor === 'end' ? room - below : room, anchor)
    // The last verse goes onto a page of its own if what stands below it would not fit here.
    if (anchor === 'start' && below && count === heights.length && count > 1) count = Math.min(count, Math.max(howManyFit(heights, room - below, anchor), 1))
    if (anchor === 'start') to = from + count
    else if (to - count <= 0) await lay(0)
    else from = to - count
  }

  async function turn(way: 1 | -1) {
    if (way > 0 ? to >= items.length : from <= 0) return
    await (way > 0 ? lay(to) : lay(from - 1, 'end'))
    window.scrollTo(0, 0)
    onturn(items[from]!)
  }

  // Another address, or another place chosen.
  $effect(() => {
    void [items, start]
    untrack(() => {
      window.scrollTo(0, 0)
      void lay(start).then(() => items[from] && onturn(items[from]!))
    })
  })

  /** The same first verse stays when anything changes the size of the letters or of the screen. */
  const again = () => void lay(from)
  let drawn = false
  $effect(() => {
    void [settings.pages, settings.withMeaning, settings.size, settings.script, settings.second, settings.longMarks, settings.marks, settings.view, settings.meanings, settings.depth, redraw]
    if (drawn) untrack(again)
    drawn = true
  })

  onMount(() => {
    const watch = new ResizeObserver(again)
    for (const each of [document.documentElement, head, foot, above]) if (each) watch.observe(each, { box: 'border-box' })
    document.fonts.addEventListener('loadingdone', again)
    window.addEventListener('resize', again)
    return () => {
      watch.disconnect()
      document.fonts.removeEventListener('loadingdone', again)
      window.removeEventListener('resize', again)
    }
  })

  const busy = () => !!document.querySelector('dialog:modal')

  function ontouchend(event: TouchEvent) {
    const end = event.changedTouches[0]
    const way = touch && end && !busy() ? direction(touch, end, innerWidth) : null
    touch = null
    if (way) void turn(way === 'next' ? 1 : -1)
  }

  function onkeydown(event: KeyboardEvent) {
    const step = arrow(event)
    if (step) void turn(step)
  }
</script>

<!-- A swipe or an arrow key does the same as Back and Next. -->
<svelte:window ontouchstart={(event) => (touch = event.touches.length === 1 ? event.touches[0]! : null)} {ontouchend} {onkeydown} />

<div class="book">
  <div class="head" bind:this={head}>
    <div class="row">
      <a class="close" href={close} aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></a>
      <div class="where">
        <h1>{title}</h1>
        <p role="status">{shown.length ? place(shown[0]!, shown.at(-1)!) : ''}</p>
      </div>
      <span class="tools">
        <AaButton {letters} />
        <DisplayButton {sanskrit}>{#snippet page()}<PageChoice />{#if tight}{@render views?.()}{/if}{@render choices?.()}<ShareLink label="Share this page" name={title} />{/snippet}</DisplayButton>
      </span>
    </div>
    {@render notice?.()}
  </div>

  {#if views && !tight}<div class={{ views: true, alone }} bind:this={above}>{@render views()}</div>{/if}
  <div class={{ page: true, alone }} bind:this={page}>
    {#each shown as each, i (each.id)}<div class="item">{@render item(each, alone, i === 0)}</div>{/each}
    {#if to >= items.length}{@render after?.()}{/if}
  </div>

  <div class="foot" bind:this={foot}>
    {#each bars as { component: Bar }, i (i)}<Bar />{/each}
    <div class="read" aria-hidden="true"><span style:width="{(100 * to) / items.length}%"></span></div>
    <nav aria-label="Pages">
      <button type="button" disabled={from === 0} onclick={() => turn(-1)}>Back</button>
      <a href={list}>All verses</a>
      {#if to < items.length}
        <button type="button" class="next" onclick={() => turn(1)}>Next</button>
      {:else}{@render finish()}{/if}
    </nav>
  </div>
</div>

<style>
  /* Takes back the room that every page has at its edges, so that the rows reach the edges of the screen. */
  .book { display: flex; flex-direction: column; min-height: 100dvh; margin: calc(-1 * max(0.75rem, var(--above))) -1.25rem -2.5rem; }
  /* Its rows reach both edges of a wide screen. */
  :global(main.quiet:has(> .book)) { max-width: none; }
  /* What the keyboard reaches never stops behind either row. */
  :global(html:has(main > .book)) { scroll-padding: 5rem 0 6rem; }
  .head { position: sticky; top: 0; z-index: 2; padding-top: var(--above); background: var(--paper); border-bottom: 1px solid var(--line); }
  .row { display: grid; grid-template-columns: 1fr minmax(0, auto) 1fr; align-items: center; gap: 0.5rem; padding: 0.25rem 0.75rem; }
  .close { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; color: var(--ink); }
  .close svg { width: 1.4rem; height: 1.4rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
  .where { min-width: 0; text-align: center; }
  h1, .where p { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  h1 { font-size: 1.05rem; line-height: 1.4; letter-spacing: 0; }
  .where p { margin: 0; color: var(--muted); font-size: 0.85rem; line-height: 1.4; }
  .tools { display: flex; justify-content: flex-end; }
  @media (min-width: 60rem) {
    .tools { gap: 0.75rem; }
  }
  /* A phone has no room to centre the title between a cross and three buttons. */
  @media (max-width: 39.99rem) {
    .row { grid-template-columns: auto minmax(0, 1fr) auto; gap: 0.25rem; padding-inline: 0.5rem; }
    .where { text-align: start; }
    .tools > :global(*:not(.panel)) { min-width: 2.4rem; }
  }
  .page, .views { width: 100%; max-width: calc(46rem * max(1, var(--scale))); margin: 0 auto; padding: 1rem 1.25rem; }
  .page { flex: 1; }
  .views { padding-block: 0.75rem 0; }
  .page.alone { padding-bottom: 2rem; }
  .item { display: flow-root; }
  .foot { position: sticky; bottom: 0; z-index: 1; background: var(--raised); }
  .read { height: 3px; background: var(--line); }
  .read span { display: block; height: 100%; background: var(--accent); }
  nav { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 0.75rem; max-width: 46rem; margin: 0 auto; padding: 0.6rem 1rem calc(0.6rem + env(safe-area-inset-bottom, 0px)); }
  nav a { padding: 0 0.5rem; line-height: 3rem; text-decoration: none; }
  nav button, nav :global(.last) { min-height: 3rem; padding: 0 0.75rem; border: 1px solid var(--line); border-radius: 1.5rem; background: var(--paper); color: var(--ink); font-weight: 600; line-height: 1.3; cursor: pointer; }
  nav :global(a.last) { display: grid; place-items: center; text-align: center; text-decoration: none; }
  nav button:disabled { opacity: 0.45; cursor: default; }
  nav .next, nav :global(.last) { border-color: var(--action); background: var(--action); color: var(--on-action); }
  /* A verse alone on a wide screen has its meanings beside it. */
  @media (min-width: 60rem) {
    .alone { max-width: 72rem; padding-inline: 2rem; }
    .page.alone { padding-top: 1.25rem; }
  }
  /* A phone on its side keeps the room for the text. */
  @media (max-height: 24rem) {
    .where p { display: none; }
    nav { padding-block: 0.25rem; }
    nav button, nav :global(.last) { min-height: 2.75rem; }
  }
  @media print {
    .head, .views, .foot { display: none; }
    .book { display: block; }
  }
</style>
