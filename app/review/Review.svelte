<script lang="ts">
  import { tick } from 'svelte'
  import Card from './Card.svelte'
  import { content, placeOf, recorded } from './content'
  import { type Decision, type Item } from './model'
  import { ReviewStore } from './store.svelte'

  let { rest = [] }: { rest?: string[] } = $props()

  const groups = [
    { id: 'breaks', label: 'Word breaks', has: (item: Item) => ['pieces', 'meaning', 'line'].includes(item.kind) },
    { id: 'audio', label: 'Recordings', has: (item: Item) => item.kind === 'clip' },
    { id: 'voices', label: 'Voices', has: (item: Item) => item.kind === 'voice' },
  ]

  const store = new ReviewStore(content, recorded)
  const group = $derived(groups.find(({ id }) => id === rest[0]) ?? groups[0]!)
  let skipped = $state<string[]>([])
  let message = $state('')
  let area: HTMLElement

  const open = $derived(store.queue.open.filter(group.has))
  const answered = $derived(store.queue.answered.filter(group.has).length)
  // Skipped items wait at the end, in the order they were skipped.
  const item = $derived(
    open.find(({ id }) => !skipped.includes(id)) ?? open.toSorted((a, b) => skipped.indexOf(a.id) - skipped.indexOf(b.id))[0],
  )

  async function next(change: () => void) {
    change()
    message = ''
    await tick()
    area.focus({ preventScroll: true })
    area.scrollIntoView({ block: 'nearest' })
  }

  const answer = (current: Item, given: Pick<Decision, 'verdict' | 'correction' | 'choice' | 'note'>) => next(() => store.answer(current, given))
  const skip = (current: Item) => next(() => (skipped = [...skipped.filter((id) => id !== current.id), current.id]))

  function undo() {
    const undone = store.undo()
    if (!undone) return
    skipped = skipped.filter((id) => id !== undone.id)
    const home = groups.find(({ id }) => id === (undone.id.startsWith('clip/') ? 'audio' : undone.id.startsWith('voice/') ? 'voices' : 'breaks'))!
    if (home.id !== group.id) location.hash = `#/review/${home.id}`
    message = 'The last answer was removed.'
  }

  async function save() {
    const name = `shloka-path-review-${new Date().toISOString().slice(0, 10)}.json`
    const file = new File([store.exportText()], name, { type: 'application/json' })
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        return
      } catch (error) {
        if ((error as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(file)
    const link = Object.assign(document.createElement('a'), { href: url, download: name })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }

  async function add(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    try {
      const count = store.add(await file.text())
      message = count === 1 ? '1 answer was added.' : `${count} answers were added.`
    } catch (error) {
      message = (error as Error).message
    }
    input.value = ''
  }
</script>

<h1>Check breaks and audio</h1>
<nav aria-label="What to review">
  {#each groups as { id, label, has } (id)}
    <a href="#/review/{id}" aria-current={group.id === id ? 'page' : undefined}>{label} <span>{store.queue.open.filter(has).length}</span></a>
  {/each}
</nav>

<div bind:this={area} tabindex="-1" role="group" aria-label="Item to review">
  {#if item}
    <p class="progress">{answered} of {answered + open.length} answered.{#if group.id === 'breaks'}&nbsp;{store.approvedVerses} of {store.content.verses.length} verses approved in full.{/if}</p>
    {#key item}
      <Card
        {item}
        verse={store.content.verses.find(({ id }) => id === item.verse)}
        place={placeOf(item)}
        onanswer={(given) => answer(item, given)}
        onskip={() => skip(item)}
      />
    {/key}
  {:else if answered}
    <p>Everything here has an answer.</p>
  {:else}
    <p>There is nothing to review here yet.</p>
  {/if}
</div>

<p role="status">{message}</p>
{#if store.problem}<p class="problem" role="alert">{store.problem}</p>{/if}

<h2>Your answers</h2>
<p>
  {#if store.answers.length}
    {store.answers.length} {store.answers.length === 1 ? 'answer is' : 'answers are'} saved on this device only. Save the review file and attach it in the project chat to have {store.answers.length === 1 ? 'it' : 'them'} applied.
  {:else}
    Answers stay on this device until you save a review file and attach it in the project chat.
  {/if}
</p>
{#if store.outcome.rejected.length}
  <p>{store.outcome.rejected.length} earlier {store.outcome.rejected.length === 1 ? 'answer no longer matches' : 'answers no longer match'} the text, so {store.outcome.rejected.length === 1 ? 'that item is' : 'those items are'} back in the list.</p>
{/if}
<div class="actions">
  <button type="button" onclick={save} disabled={!store.answers.length}>Save review file</button>
  <button type="button" onclick={undo} disabled={!store.answers.length}>Undo last answer</button>
  <label class="file">Add answers from a file <input type="file" accept=".json,application/json" onchange={add} /></label>
</div>

<style>
  nav { display: flex; flex-wrap: wrap; gap: 0 1.25rem; margin: 0.75rem 0; }
  nav a { line-height: 2.75rem; color: var(--muted); text-decoration: none; border-bottom: 2px solid transparent; }
  nav a[aria-current] { color: var(--ink); border-color: var(--accent); }
  nav span { font-variant-numeric: tabular-nums; }
  [role='group'] { outline: none; scroll-margin-top: 1rem; }
  .progress { color: var(--muted); }
  .problem { color: var(--accent); font-weight: 600; }
  .actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
  button, .file {
    min-height: 2.75rem;
    padding: 0.55rem 1rem;
    border: 1px solid var(--muted);
    border-radius: 6px;
    background: var(--raised);
    cursor: pointer;
  }
  button:disabled { opacity: 0.55; cursor: default; }
  .file { position: relative; }
  .file:focus-within { outline: 3px solid var(--accent); outline-offset: 2px; }
  .file input { position: absolute; inset: 0; opacity: 0; width: 100%; cursor: pointer; }
</style>
