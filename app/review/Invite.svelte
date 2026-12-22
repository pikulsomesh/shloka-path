<script lang="ts">
  import { texts } from '../lib/text'
  import type { Checks, Invitation } from './checks.svelte'
  import { textOf } from './content'
  import { toCode } from './invite'
  import type { Item } from './model'

  let { checks, open }: { checks: Checks; open: Item[] } = $props()

  const SIZE = 25
  const kinds = [
    { id: 'breaks', label: 'Word breaks', ask: 'whether the words are divided correctly', has: ({ kind }: Item) => ['pieces', 'meaning', 'line'].includes(kind) },
    { id: 'meanings', label: 'Meanings', ask: 'whether the English meanings are right', has: ({ kind }: Item) => kind === 'sense' },
  ]
  let kindId = $state('breaks')
  let textId = $state(texts[0]!.id)
  let message = $state('')
  let shown = $state('')

  const kind = $derived(kinds.find(({ id }) => id === kindId)!)
  const sent = $derived(new Set(checks.invitations.flatMap(({ ids }) => ids)))
  // Each link takes the next items, so that two people don't check the same ones by accident.
  const next = $derived(open.filter((item) => kind.has(item) && !sent.has(item.id) && textOf(item)?.id === textId).slice(0, SIZE))

  const linkOf = ({ ids }: Invitation) => `${location.origin}${location.pathname}#/review/check/${toCode(ids)}`

  async function share(invitation: Invitation) {
    const url = linkOf(invitation)
    const ask = invitation.about.endsWith(kinds[1]!.label.toLowerCase()) ? kinds[1]!.ask : kinds[0]!.ask
    const text = `Could you check ${invitation.ids.length} items for me, ${ask}? (${invitation.about}) The link opens in your browser, with no account. At the end, press "Send my answers" and send me the small file.`
    message = ''
    shown = ''
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try {
        return await navigator.share({ text, url })
      } catch (error) {
        if ((error as Error).name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      message = 'The message and its link were copied. Paste them into a chat or an email.'
    } catch {
      shown = url
      message = 'Copy this link and send it.'
    }
  }

  function make() {
    const title = texts.find(({ id }) => id === textId)!.title
    const invitation = { ids: next.map(({ id }) => id), about: `${title}, ${kind.label.toLowerCase()}`, at: new Date().toISOString() }
    checks.invite(invitation)
    void share(invitation)
  }
</script>

<h2>Ask someone to check</h2>
<p>Send up to {SIZE} items to a person who reads Sanskrit. They need no account. Add the file they send back above, and nothing changes until you decide on each answer.</p>
<div class="choices">
  <label>What <select bind:value={kindId}>{#each kinds as { id, label } (id)}<option value={id}>{label}</option>{/each}</select></label>
  <label>Text <select bind:value={textId}>{#each texts as { id, title } (id)}<option value={id}>{title}</option>{/each}</select></label>
</div>
{#if next.length}
  <button type="button" onclick={make}>Make a link for {next.length} {next.length === 1 ? 'item' : 'items'}</button>
{:else}
  <p>Everything here has been answered or sent out.</p>
{/if}
<p role="status">{message}</p>
{#if shown}<input readonly aria-label="Link" value={shown} onfocus={(event) => event.currentTarget.select()} />{/if}

{#if checks.invitations.length}
  <ul>
    {#each checks.invitations as invitation (invitation.at)}
      <li>
        <span>{invitation.about}, {new Date(invitation.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}: {checks.answeredIn(invitation)} of {invitation.ids.length} answered</span>
        <button type="button" onclick={() => share(invitation)}>Send again</button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .choices { display: flex; flex-wrap: wrap; gap: 0.6rem 1.25rem; margin: 1rem 0; }
  label { display: block; min-width: 0; color: var(--muted); }
  select { display: block; margin-top: 0.2rem; }
  input {
    display: block;
    max-width: 100%;
    min-height: 2.75rem;
    margin-top: 0.2rem;
    padding: 0.3rem 0.6rem;
    border: 1px solid var(--muted);
    border-radius: 6px;
    background: var(--raised);
    color: var(--ink);
  }
  input { width: 100%; }
  button { min-height: 2.75rem; padding: 0.4rem 1rem; border: 1px solid var(--muted); border-radius: 6px; background: var(--raised); cursor: pointer; }
  ul { list-style: none; margin: 1rem 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; padding: 0.5rem 0; border-top: 1px solid var(--line); }
</style>
