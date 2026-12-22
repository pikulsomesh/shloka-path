<script lang="ts">
  import { tick } from 'svelte'
  import Card from './Card.svelte'
  import { Checks, urgency } from './checks.svelte'
  import { placeOf, recorded } from './content'
  import Invite from './Invite.svelte'
  import type { Content, Decision, Item } from './model'
  import { sendFile } from './send'
  import { ReviewStore } from './store.svelte'

  let { rest, content }: { rest: string[]; content: Content } = $props()

  // The content never changes while the page is open.
  // svelte-ignore state_referenced_locally
  const store = new ReviewStore(content, recorded)
  const checks = new Checks()

  const groups = [
    { id: 'breaks', label: 'Word breaks', has: (item: Item) => ['pieces', 'meaning', 'line'].includes(item.kind) },
    { id: 'meanings', label: 'Meanings', has: (item: Item) => item.kind === 'sense' },
    { id: 'audio', label: 'Recordings', has: (item: Item) => item.kind === 'clip' },
    { id: 'voices', label: 'Voices', has: (item: Item) => item.kind === 'voice' },
    { id: 'checked', label: 'From checkers', has: (item: Item) => checks.on(item).length > 0 },
  ]
  const shown = $derived(groups.filter(({ id }) => id !== 'checked' || checks.files.length > 0))

  const group = $derived(groups.find(({ id }) => id === rest[0]) ?? groups[0]!)
  let skipped = $state<string[]>([])
  let message = $state('')
  let area: HTMLElement

  const open = $derived.by(() => {
    const items = store.queue.open.filter(group.has)
    return group.id === 'checked' ? items.toSorted((a, b) => urgency(checks.on(a)) - urgency(checks.on(b))) : items
  })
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
    const home = groups.find(({ id }) => id === ({ clip: 'audio', voice: 'voices', sense: 'meanings' }[undone.id.split('/')[0]!] ?? 'breaks'))!
    if (group.id !== 'checked' && home.id !== group.id) location.hash = `#/review/${home.id}`
    message = 'The last answer was removed.'
  }

  const save = () => sendFile(`shloka-path-review-${new Date().toISOString().slice(0, 10)}.json`, store.exportText())

  async function add(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      if (text.includes('shloka-path-check')) {
        const { from = 'a checker', decisions } = checks.add(text)
        message = `${decisions.length} ${decisions.length === 1 ? 'answer' : 'answers'} from ${from} added. Decide on each under "From checkers".`
      } else {
        const count = store.add(text)
        message = count === 1 ? '1 answer was added.' : `${count} answers were added.`
      }
    } catch (error) {
      message = (error as Error).message
    }
    input.value = ''
  }
</script>

<h1>Check breaks and audio</h1>
<nav aria-label="What to review">
  {#each shown as { id, label, has } (id)}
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
        opinions={checks.on(item)}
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
{#each [store.problem, checks.problem].filter(Boolean) as problem (problem)}<p class="problem" role="alert">{problem}</p>{/each}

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

<Invite {checks} open={store.queue.open} />

<style>
  nav { display: flex; flex-wrap: wrap; gap: 0.25rem; margin: 0.75rem 0; }
  nav a { padding: 0 0.9rem; border-radius: 1.4rem; color: var(--muted); line-height: 2.75rem; }
  nav a[aria-current] { background: var(--accent-wash); color: var(--accent); font-weight: 600; }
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
