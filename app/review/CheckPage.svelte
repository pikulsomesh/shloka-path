<script lang="ts">
  import { tick } from 'svelte'
  import Card from './Card.svelte'
  import { placeOf, textOf } from './content'
  import { fromCode } from './invite'
  import { latest, listItems, readCheckFile, same, type CheckFile, type Content, type Decision, type Item } from './model'
  import { sendFile } from './send'

  /** What an invited person sees. Their answers stay on their device until they send them. */
  let { rest, content }: { rest: string[]; content: Content } = $props()

  const KEY = 'shloka-path-my-checks'
  // Neither changes while the page is open: another link makes a new page.
  // svelte-ignore state_referenced_locally
  const ids = fromCode(rest[1] ?? '')
  // svelte-ignore state_referenced_locally
  const all = new Map(ids && listItems(content).map((item) => [item.id, item]))
  const items = ids?.flatMap((id) => all.get(id) ?? []) ?? []

  let file = $state.raw<CheckFile>(read())
  let skipped = $state<string[]>([])
  let message = $state('')
  let unsaved = $state(false)
  let area = $state<HTMLElement>()

  const answers = $derived.by(() => {
    const given = latest(file.decisions)
    return items.flatMap((item) => {
      const decision = given.get(item.id)
      return decision && same(decision.seen, item.seen) ? [decision] : []
    })
  })
  const open = $derived(items.filter(({ id }) => !answers.some((answer) => answer.id === id)))
  const item = $derived(open.find(({ id }) => !skipped.includes(id)) ?? open.toSorted((a, b) => skipped.indexOf(a.id) - skipped.indexOf(b.id))[0])
  const title = items[0] && textOf(items[0])?.title

  function read(): CheckFile {
    try {
      const saved = localStorage.getItem(KEY)
      if (saved) return readCheckFile(saved)
    } catch {
      // Damaged or blocked storage: start afresh.
    }
    return { format: 'shloka-path-check', version: 1, by: crypto.randomUUID(), decisions: [] }
  }

  function save(change: Partial<CheckFile>) {
    file = { ...file, ...change }
    try {
      localStorage.setItem(KEY, JSON.stringify(file))
      unsaved = false
    } catch {
      unsaved = true
    }
  }

  async function next(change: () => void) {
    change()
    message = ''
    await tick()
    area?.focus({ preventScroll: true })
    area?.scrollIntoView({ block: 'nearest' })
  }

  const answer = (current: Item, given: Pick<Decision, 'verdict' | 'correction' | 'choice' | 'note'>) =>
    next(() => save({ decisions: [...file.decisions.filter(({ id }) => id !== current.id), { id: current.id, seen: current.seen, at: new Date().toISOString(), ...given }] }))
  const skip = (current: Item) => next(() => (skipped = [...skipped.filter((id) => id !== current.id), current.id]))

  function undo() {
    const last = answers.toSorted((a, b) => Date.parse(a.at) - Date.parse(b.at)).at(-1)
    if (last) next(() => save({ decisions: file.decisions.filter(({ id }) => id !== last.id) }))
  }

  async function send() {
    const text = JSON.stringify({ ...file, from: file.from?.trim() || undefined, decisions: answers }, null, 2)
    // A plain text file, because phones refuse to share .json files.
    const result = await sendFile(`shloka-path-check-${new Date().toISOString().slice(0, 10)}.txt`, `${text}\n`)
    if (result === 'saved') message = 'The file is in your downloads. Attach it to a reply to the person who sent you the link.'
    if (result === 'shared') message = 'Thank you. Your answers are on their way.'
  }
</script>

{#if !ids || !items.length}
  <h1>This link does not work</h1>
  <p>{ids ? 'The text has changed since the link was made.' : 'Part of the link is missing.'} Ask the person who sent it for a new one.</p>
{:else}
  <h1>Please check {items.length} {items.length === 1 ? 'item' : 'items'}</h1>
  <p>They are from {title}. For each one, say whether it is right, correct it, or leave a note. Skip anything you are unsure of. The person who invited you decides what changes.</p>
  {#if items.length < ids.length}<p>{ids.length - items.length} more in this link have changed since it was made, so they are left out.</p>{/if}

  <div bind:this={area} tabindex="-1" role="group" aria-label="Item to check">
    <p class="progress">{answers.length} of {items.length} answered.</p>
    {#if item}
      {#key item}
        <Card
          {item}
          verse={content.verses.find(({ id }) => id === item.verse)}
          place={placeOf(item)}
          approve="This is right"
          onanswer={(given) => answer(item, given)}
          onskip={() => skip(item)}
        />
      {/key}
    {:else}
      <p>That was the last one. Please send your answers now.</p>
    {/if}
  </div>
  {#if unsaved}<p class="problem" role="alert">This browser is not keeping your answers. Send them before you close the page.</p>{/if}

  <h2>Send your answers</h2>
  <p>They are only on this device until you send them. You can send some now and the rest later.</p>
  <label>Your name, if you are happy to give it <input value={file.from ?? ''} oninput={(event) => save({ from: event.currentTarget.value })} autocomplete="name" /></label>
  <div class="actions">
    <button type="button" class={{ last: !item }} onclick={send} disabled={!answers.length}>Send my answers</button>
    <button type="button" onclick={undo} disabled={!answers.length}>Undo last answer</button>
  </div>
  <p role="status">{message}</p>
{/if}

<style>
  [role='group'] { outline: none; scroll-margin-top: 1rem; }
  .progress { color: var(--muted); }
  .problem { color: var(--accent); font-weight: 600; }
  label { display: block; }
  input {
    display: block;
    width: 100%;
    max-width: 24rem;
    min-height: 2.75rem;
    margin-top: 0.3rem;
    padding: 0.3rem 0.6rem;
    border: 1px solid var(--muted);
    border-radius: 6px;
    background: var(--raised);
    color: var(--ink);
    font: inherit;
  }
  .actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
  button { min-height: 2.75rem; padding: 0.4rem 1rem; border: 1px solid var(--muted); border-radius: 6px; background: var(--raised); cursor: pointer; }
  button:disabled { opacity: 0.55; cursor: default; }
  .last { background: var(--ink); border-color: var(--ink); color: var(--paper); font-weight: 600; }
</style>
