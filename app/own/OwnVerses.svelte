<script lang="ts">
  import { tick } from 'svelte'
  import type { Word } from '../../content/types'
  import type { Scheme } from '../../tools/newtext/script'
  import ChantFrom from '../device-voice/ChantFrom.svelte'
  import type { PlayerVerse } from '../player/catalog'
  import Choice from '../lib/Choice.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { show } from '../lib/settings.svelte'
  import MarksKey from '../reader/MarksKey.svelte'
  import WordDetails from '../reader/WordDetails.svelte'
  import OwnVerse from './OwnVerse.svelte'
  import { PasteError, publishedWords, readPasted, type Reading } from './read-verse'
  import { savedVerses, saveVerses, type Saved } from './saved'
  import { fetchAll } from '../lib/chapters'
  import { t } from '../lib/labels'

  /** The saved text that the address names. The text itself never goes in the address. */
  let { open }: { open?: string } = $props()

  let words = $state.raw(publishedWords())
  // Longer texts are fetched when they are needed. Their words help here too.
  fetchAll()?.then(() => (words = publishedWords()), () => {})
  let saved = $state.raw(savedVerses())
  let kept = $state(true)
  let typed = $state('')
  let problem = $state('')
  let removed = $state.raw<{ one: Saved; at: number } | null>(null)
  let view = $state<'easy' | 'printed'>('easy')
  let picked = $state.raw<Word[] | null>(null)
  let result = $state<HTMLElement>()

  const current = $derived(saved.find((one) => one.id === open))
  const reading = $derived(current && read(current))

  /** For the computer voice on this device. */
  const verses = $derived<PlayerVerse[]>(!reading || typeof reading === 'string' ? [] : reading.verses.map(({ verse, metre }, i) => ({
    id: `own/${open}/${i}`,
    label: verse.number ? t`Verse ${verse.number}` : t('Your verse'),
    text: { id: 'own', title: t('Your own verses'), sanskrit: true },
    sectionId: 'own',
    section: t('Your own verses'),
    metre: metre.name ? verse.metre : undefined,
    lines: verse.lines,
    audioReview: 'unreviewed',
    page: `#/my-verses/${open}`,
  })))
  /** None of them is recorded. */
  const items = $derived(verses.map((verse) => ({ verse, lines: [] })))

  const spellings: { value: Scheme; label: string }[] = [
    { value: 'itrans', label: 'ITRANS' },
    { value: 'hk', label: 'Harvard-Kyoto' },
  ]

  function read({ text, spelling }: Saved): Reading | string {
    try {
      return readPasted(text, words, spelling)
    } catch (error) {
      return error instanceof PasteError ? error.message : t('This text could not be read.')
    }
  }

  function keep(verses: Saved[]) {
    saved = verses
    kept = saveVerses(verses)
  }

  async function add(event: SubmitEvent) {
    event.preventDefault()
    const one: Saved = { id: crypto.randomUUID().slice(0, 8), text: typed.trim() }
    const answer = read(one)
    problem = typeof answer === 'string' ? answer : ''
    if (problem) return
    const same = saved.find(({ text }) => text === one.text)
    if (!same) keep([one, ...saved])
    typed = ''
    removed = null
    location.hash = `#/my-verses/${(same ?? one).id}`
    // The address changes a moment later, and only then is the verse there.
    addEventListener('hashchange', () => tick().then(() => result?.focus()), { once: true })
  }

  function remove(one: Saved) {
    removed = { one, at: saved.indexOf(one) }
    keep(saved.filter((other) => other !== one))
    location.hash = '#/my-verses'
  }

  function putBack() {
    if (!removed) return
    keep(saved.toSpliced(removed.at, 0, removed.one))
    location.hash = `#/my-verses/${removed.one.id}`
    removed = null
  }

  /** The first words, in the learner's script. */
  function opening(one: Saved): string {
    const answer = read(one)
    if (typeof answer === 'string') return one.text.slice(0, 40)
    return `${show(answer.verses[0]!.verse.lines[0]!.printed.split(' ').slice(0, 4).join(' '))} …`
  }
</script>

{#if current && reading}
  <p><a class="back" href="#/my-verses">Add or choose another</a></p>
  <section bind:this={result} tabindex="-1" aria-label="Your verse">
    {#if typeof reading === 'string'}
      <p role="alert">{reading}</p>
    {:else}
      <p><span class="unreviewed">Unreviewed</span> These word breaks were made automatically and may be wrong.</p>
      {#if reading.scheme === 'itrans' || reading.scheme === 'hk'}
        <Choice
          label="Roman spelling it was typed in"
          options={spellings}
          bind:value={() => reading.scheme, (spelling) => keep(saved.map((one) => (one === current ? { ...one, spelling } : one)))}
        />
      {/if}
      {#each reading.notes as note, i (i)}<p class="note">{note}</p>{/each}
      <div class="view">
        <Choice label="View" hideLabel options={[{ value: 'easy', label: 'Easy to say' }, { value: 'printed', label: 'As printed' }]} bind:value={view} />
        <ScriptButton />
      </div>
      {#if view === 'easy'}<MarksKey />{/if}
      {#each reading.verses as own, i (own.verse.id)}
        <OwnVerse {...own} {view} title={own.verse.number ? `Verse ${own.verse.number}` : ''} onpick={(words) => (picked = words)}><ChantFrom {items} at={i} /></OwnVerse>
      {/each}
    {/if}
  </section>
  <p class="private">Kept only on this device. <button type="button" class="chip" onclick={() => remove(current)}>Delete this text</button></p>
{:else}
  <form onsubmit={add}>
    <label for="own-text">Paste a verse in Devanagari or Roman letters</label>
    <textarea id="own-text" bind:value={typed} rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="own-help" aria-invalid={problem ? 'true' : undefined}></textarea>
    <p id="own-help" class="private">You get word breaks, a metre check and reading marks. The verse stays on this device.</p>
    {#if problem}<p role="alert" class="note">{problem}</p>{/if}
    <button class="filled">Show the verse</button>
  </form>
  {#if removed}<p role="status">Deleted. <button type="button" class="chip" onclick={putBack}>Put it back</button></p>{/if}
  {#if saved.length}
    <h2>Saved on this device</h2>
    <ul>
      {#each saved as one (one.id)}<li><a class="opens" href="#/my-verses/{one.id}" lang="sa">{opening(one)}</a></li>{/each}
    </ul>
  {/if}
{/if}
{#if !kept}<p role="alert">This browser did not let the app save, so your verses last only until you close it.</p>{/if}

{#if picked}
  {#key picked}<WordDetails words={picked} onclose={() => (picked = null)} />{/key}
{/if}

<style>
  section { outline: none; }
  form { max-width: 40rem; }
  label { display: block; margin: 1rem 0 0.4rem; }
  textarea {
    display: block;
    width: 100%;
    padding: 0.75rem;
    border: 1px solid var(--muted);
    border-radius: 0.6rem;
    background: var(--raised);
    color: var(--ink);
    font: 1.2rem/1.6 var(--verse), var(--deva);
    resize: vertical;
  }
  .private { color: var(--muted); }
  .note { padding-left: 0.75rem; border-left: 3px solid var(--accent); }
  .view { display: flex; align-items: center; justify-content: space-between; margin-top: 1rem; }
  ul { list-style: none; margin: 0.5rem 0; padding: 0; }
  li { border-bottom: 1px solid var(--line); }
  li a { display: block; padding: 0.5rem 0; font: 1.2rem/1.5 var(--script), var(--verse), var(--deva); overflow-wrap: anywhere; }
</style>
