<script lang="ts">
  import { untrack } from 'svelte'
  import { t } from '../lib/labels'
  import { linkTo } from '../lib/preset'
  import { settings } from '../lib/settings.svelte'
  import ForWhom from '../share/ForWhom.svelte'
  import { texts } from '../lib/text'
  import { MOST_PEOPLE, partAddress, peopleIn, shareOut } from './family'
  import { describe } from './vow'

  /** A text and a number of people, such as ["vsn", "4"], or nothing. */
  let { rest }: { rest: string[] } = $props()

  const USUAL = 4

  const start = untrack(() => texts.find(({ id }) => id === rest[0]) ?? texts[0]!)
  let textId = $state(start.id)
  let people = $state<number | null>(untrack(() => peopleIn(rest[1], Math.min(MOST_PEOPLE, start.verses.length))) ?? Math.min(USUAL, start.verses.length))
  let sent = $state.raw<{ part: number; message: string; link?: string } | null>(null)

  let reader = $state.raw({ language: settings.meanings, script: settings.script })

  const text = $derived(texts.find(({ id }) => id === textId)!)
  const most = $derived(Math.min(MOST_PEOPLE, text.verses.length))
  const parts = $derived(people !== null && Number.isInteger(people) && people >= 2 && people <= most ? shareOut(text.verses, people) : [])

  // The division stands in the address, so that going back to this page, or reloading it, gives the same parts.
  $effect(() => {
    if (parts.length > 0) history.replaceState(history.state, '', `#/vow/family/${textId}/${parts.length}`)
  })
  $effect(() => {
    void [parts, reader]
    sent = null
  })

  const linkOf = (verses: (typeof parts)[number]) => linkTo(partAddress(verses), reader, `${location.origin}${location.pathname}`)

  async function send(part: number) {
    const verses = parts[part]!
    const url = linkOf(verses)
    const message = t`Your part of our reading of ${text.title}: ${describe(verses, text)}`
    sent = null
    if (matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: message, url })
        return
      } catch (error) {
        // Closing the share sheet is not a failure.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${message}\n${url}`)
      sent = { part, message: t('Copied. Paste it into a message.') }
    } catch {
      sent = { part, message: t('Copy this link and send it.'), link: url }
    }
  }
</script>

<p class="back"><a href="#/vow">A reading vow</a></p>
<h1>Share out a reading</h1>
<p>Read a text together, each person a part. Everyone gets a link to their own verses, and nobody needs an account.</p>

<div class="choices">
  <label>
    Text
    <select bind:value={textId}>
      {#each texts as each (each.id)}<option value={each.id}>{each.title}</option>{/each}
    </select>
  </label>
  <label>
    Number of people
    <input type="number" inputmode="numeric" min="2" max={most} bind:value={people} />
  </label>
  <div><ForWhom bind:reader /></div>
</div>

{#if parts.length === 0}
  <p role="status">Choose a whole number from 2 to {most}.</p>
{:else}
  <ol>
    {#each parts as verses, i (i)}
      {const where = $derived(describe(verses, text))}
      <li>
        <div class="row">
          <div><strong>{t`Part ${i + 1} of ${parts.length}`}</strong><br /><a class="go" href={partAddress(verses)}>{where}</a></div>
          <button type="button" class="progress-button" aria-label={t`Share part ${i + 1}`} onclick={() => send(i)}>Share</button>
        </div>
        <div role="status">
          {#if sent?.part === i}
            <p>{sent.message}</p>
            {#if sent.link}<input class="link" readonly aria-label="Link" value={sent.link} onfocus={(event) => event.currentTarget.select()} />{/if}
          {/if}
        </div>
      </li>
    {/each}
  </ol>
  <p class="quiet">Each link holds only the first and last verse of a part, the language and the letters. It holds no names, and the app does not know who reads which part.</p>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .choices { display: grid; gap: 1.25rem; max-width: 40rem; margin: 1.5rem 0; }
  label { display: grid; gap: 0.4rem; }
  select { width: 100%; }
  input { width: 100%; min-height: 2.75rem; padding: 0.5rem 0.75rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); font: inherit; }
  label input { max-width: 8rem; }
  ol { list-style: none; max-width: 40rem; margin: 0; padding: 0; border-top: 1px solid var(--line); }
  li { padding: 0.75rem 0; border-bottom: 1px solid var(--line); }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem 1rem; }
  .row > div { min-width: 0; overflow-wrap: anywhere; }
  .row button { flex: none; }
  .quiet { color: var(--muted); }
</style>
