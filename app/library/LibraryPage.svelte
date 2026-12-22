<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { t } from '../lib/labels'
  import { askInside } from '../reader/ask'
  import BookRow from './BookRow.svelte'
  import { allUnreviewed, books, modes } from './catalog'
  import { addressFor, everything, found, groups, options, readView, type Group, type Order, type View } from './filter'
  import Filters from './Filters.svelte'
  import { mine } from './mine.svelte'

  /** What was chosen, such as ["kind=puranas", "for=listen"]. */
  let { rest }: { rest: string[] } = $props()

  let view = $derived<View>(readView(rest))
  let sheet: HTMLDialogElement
  let field: HTMLInputElement

  /** Favourites as they were when the page opened or a choice was made, so that a heart taken off by mistake stays in sight. */
  let own = $state.raw(mine())
  const shown = $derived(found(books, view, own))
  const chosen = $derived(groups.flatMap((group) => (view.choices[group] as string[]).map((choice) => ({ group, choice, label: t(options[group][choice]!) }))))
  const empty = $derived(shown.length === 0)

  // labels
  const purpose = { read: 'Choose a book to read.', listen: 'Choose a book to hear.', practise: 'Choose a book to practise.', 'by-heart': 'Choose a book to learn by heart.' }
  // labels
  const orders: Record<Order, string> = { first: 'Suggested', title: 'A to Z', short: 'Shortest first' }

  /** The address follows without a new step in the history, so that Back leaves the Library at once and returns to the same choices. */
  function show(next: View) {
    own = mine()
    view = next
    history.replaceState(history.state, '', addressFor(next))
  }

  function toggle(group: Group, choice: string) {
    const before = view.choices[group] as string[]
    show({ ...view, choices: { ...view.choices, [group]: before.includes(choice) ? before.filter((other) => other !== choice) : [...before, choice] } })
  }

  const clear = () => {
    show({ ...everything(), order: view.order, mode: view.mode })
    field.focus()
  }

  /** The chip goes away under the finger or key, so the next thing to press is the search. */
  function remove(group: Group, choice: string) {
    toggle(group, choice)
    field.focus({ preventScroll: true })
  }

  /** Remembers how far down the list a book was opened, for Back. */
  const keepScroll = () => history.replaceState({ ...history.state, scroll: scrollY }, '')
  onMount(() => {
    const down: unknown = history.state?.scroll
    if (typeof down === 'number') void tick().then(() => window.scrollTo(0, down))
  })
</script>

<p>
  {view.mode ? t(purpose[view.mode]) : t('Every book in the app. Choose one, then read it, hear it or practise it.')}
  {#if allUnreviewed}Word breaks, meanings and chanting are <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}
</p>

<div class="page">
  <aside aria-label="Filters"><Filters {view} mine={own} ontoggle={toggle} /></aside>

  <div>
    <div class="tools">
      <label class="find">
        <span class="sr-only">Find a book by its title</span>
        <input bind:this={field} type="search" placeholder={t('Find a book')} autocomplete="off" autocapitalize="off" spellcheck="false" value={view.query} oninput={(event) => show({ ...view, query: event.currentTarget.value })} />
      </label>
      <button type="button" class="chip filter" aria-haspopup="dialog" onclick={() => sheet.showModal()}>{chosen.length > 0 ? t`Filter (${chosen.length})` : t('Filter')}</button>
    </div>

    {#if chosen.length > 0}
      <ul class="chosen" aria-label="Chosen filters">
        {#each chosen as { group, choice, label } (group + choice)}
          <li><button type="button" class="chip" aria-label="Remove {label}" onclick={() => remove(group, choice)}>{label} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></button></li>
        {/each}
        <li><button type="button" class="clear" onclick={clear}>Clear all</button></li>
      </ul>
    {/if}
    <div class="top">
      <p class="count" role="status">{shown.length === 1 ? t('1 book') : t`${shown.length} books`}</p>
      <label class="order"><span>Order</span>
        <select value={view.order} onchange={(event) => show({ ...view, order: event.currentTarget.value as Order })}>
          {#each Object.entries(orders) as [order, label] (order)}<option value={order}>{t(label)}</option>{/each}
        </select>
      </label>
    </div>

    {#if empty}
      {#if view.choices.mine.includes('favourites') && own.favourites.size === 0}
        <p>No favourite books yet. Tap the heart beside a book, and it stands on top in Read, Listen and Practise.</p>
      {:else}
        <p>No book fits all of this.</p>
      {/if}
      {#if chosen.length > 0 || view.query}<p><button type="button" class="chip" onclick={clear}>Show every book</button></p>{/if}
    {:else}
      <!-- A tap on any link in the list leaves the page. -->
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <ul class="books" aria-label="Books" onclick={keepScroll}>
        {#each shown as book (book.id)}<BookRow {book} mode={view.mode} first={view.order === 'first' && own.opened.size === 0} />{/each}
      </ul>
    {/if}

    {#if view.query.trim()}
      <p><a class="go" href="#/read" onclick={() => askInside(view.query.trim())}>Search inside the books</a></p>
    {/if}
    <p><a class="go" href="#/my-verses">Your own pasted verses</a></p>
  </div>
</div>

<dialog bind:this={sheet} aria-labelledby="filter-title" onclick={(event) => event.target === sheet && sheet.close()}>
  <div class="sheet">
    <div class="top"><h2 id="filter-title">Filter</h2><button type="button" class="chip" onclick={() => sheet.close()}>Close</button></div>
    <div class="scrolls"><Filters {view} mine={own} ontoggle={toggle} /></div>
    <button type="button" class="filled" onclick={() => sheet.close()}>{shown.length === 1 ? t('Show 1 book') : t`Show ${shown.length} books`}</button>
  </div>
</dialog>

<style>
  aside { display: none; }
  /* Stays in reach on a long list. */
  .tools { position: sticky; top: var(--above); z-index: 2; display: flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; padding: 0.35rem 0; background: var(--paper); }
  .find { flex: 1; min-width: 0; }
  select { width: 100%; border-radius: 1.4rem; }
  .find input { width: 100%; min-height: 2.75rem; padding: 0 1rem; border: 1px solid var(--line); border-radius: 1.4rem; background: var(--raised); color: var(--ink); font: inherit; }
  .order { display: flex; align-items: center; gap: 0.6rem; color: var(--muted); }
  .chosen, .books { list-style: none; margin: 0; padding: 0; }
  .chosen { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.75rem; }
  .chosen .chip { gap: 0.4rem; border-color: var(--accent); background: var(--accent-wash); }
  svg { flex: none; width: 1rem; height: 1rem; fill: none; stroke: currentColor; stroke-width: 2.25; stroke-linecap: round; }
  .clear { min-height: 2.75rem; padding: 0 0.75rem; border: 0; background: none; color: var(--accent); font-weight: 600; cursor: pointer; }
  .count { margin: 0; color: var(--muted); }
  .page .top { flex-wrap: wrap; gap: 0 1rem; margin: 0.5rem 0; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* From the bottom of a phone, within reach of the thumb. */
  dialog { width: 100%; max-width: 32rem; max-height: 88dvh; margin: auto auto 0; padding: 0; border: 0; border-radius: 1.5rem 1.5rem 0 0; background: var(--paper); color: var(--ink); }
  dialog::backdrop { background: rgb(26 17 13 / 0.5); }
  .sheet { display: flex; flex-direction: column; max-height: 88dvh; padding: 1rem 1.25rem calc(1rem + var(--below)); }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .top h2 { margin: 0; }
  .scrolls { flex: 1; overflow-y: auto; margin: 0.5rem -1.25rem 1rem; padding: 0 1.25rem; overscroll-behavior: contain; }

  @media (min-width: 60rem) {
    .page { display: grid; grid-template-columns: 15rem minmax(0, 1fr); gap: 2.5rem; margin-top: 1rem; }
    aside { display: block; position: sticky; top: 1rem; align-self: start; max-height: calc(100dvh - 2rem); overflow-y: auto; padding-right: 0.75rem; }
    .filter { display: none; }
    .tools { position: static; margin-top: 0; }
  }
</style>
