<script lang="ts">
  import { nameOf } from '../lib/text'
  import BreakEditor from './BreakEditor.svelte'
  import MeaningEditor from './MeaningEditor.svelte'
  import { corrected, lineAt, soundPath, type Decision, type Item, type Verse, type Word } from './model'
  import Sound from './Sound.svelte'

  type Answer = Pick<Decision, 'verdict' | 'correction' | 'choice' | 'note'>
  let { item, verse, place, onanswer, onskip }: { item: Item; verse?: Verse; place: string; onanswer: (answer: Answer) => void; onskip: () => void } = $props()

  const voices: Record<string, string> = { vagdhenu: 'Vāgdhenu', ninada: 'Ninada' }
  const line = $derived('line' in item ? lineAt(verse, item.line) : undefined)
  const words = $derived(
    !line ? []
    : item.kind === 'meaning' ? [line.words[item.word]!]
    : item.kind === 'pieces' ? line.words.filter((word) => word.at.includes(item.token))
    : line.words,
  )
  const why = $derived(
    item.kind === 'line' ? 'Whole line'
    : item.kind === 'clip' ? (item.reason === 'mismatch' ? 'Recording that may not match the text' : 'Recording')
    : item.kind === 'voice' ? 'Choose a voice'
    : item.reason === 'long' ? 'Long word'
    : item.reason === 'low' ? 'Uncertain word'
    : 'Less certain word',
  )

  let mode = $state<'view' | 'correct' | 'note'>('view')
  let easy = $state('')
  let parts = $state<string[]>([])
  // The word last typed in keeps its row of letters. Hiding it on blur would move the buttons from under a tap.
  let active = $state(0)
  let note = $state('')
  let problem = $state('')
  // Nobody can judge a recording that did not load.
  let missing = $state<Record<string, boolean>>({})
  const unheard = $derived(Object.values(missing).some(Boolean))

  function startCorrecting() {
    easy = item.kind === 'pieces' ? item.seen : (line?.easy ?? '')
    parts = item.kind === 'pieces' ? [] : words.map((word) => word.parts.join(' + '))
    active = 0
    problem = ''
    mode = 'correct'
  }

  /** Typed text in the spelling the content uses: single letters, and plain e and o. */
  const split = (text: string) => text.normalize('NFC').toLowerCase().replaceAll('ē', 'e').replaceAll('ō', 'o').split('+').map((part) => part.trim())

  function saveCorrection(event: SubmitEvent) {
    event.preventDefault()
    if (!line || item.kind === 'clip' || item.kind === 'voice') return
    const correction = item.kind === 'pieces' ? easy : item.kind === 'meaning' ? split(parts[0]!) : { easy, words: parts.map(split) }
    const result = corrected(line, item, correction)
    if (typeof result === 'string') problem = result
    else onanswer({ verdict: 'correct', correction })
  }

  function saveNote(event: SubmitEvent) {
    event.preventDefault()
    if (!note.trim()) problem = 'Say what is wrong, so that it can be fixed.'
    else onanswer({ verdict: 'redo', note: note.trim() })
  }

  function cancel() {
    problem = ''
    mode = 'view'
  }
</script>

{#snippet analysis(word: Word)}
  <li>
    <span class="form" lang="sa">{word.parts.join(' + ')}</span>
    {#if word.parts.length > 1 || word.form !== word.parts[0]}<span lang="sa" class="whole">{word.form}</span>{/if}
    {#if nameOf(word)?.meaning ?? word.meaning}<span>{word.name ? `Name ${word.name}: ` : ''}{nameOf(word)?.meaning ?? word.meaning}</span>{/if}
    {#each [...(word.inside ?? []), ...(word.join ? [`Where it meets the word before: ${word.join}`] : [])] as change (change)}<span class="quiet">{change}</span>{/each}
    {#if word.confidence !== 'high'}<span class="quiet">Confidence: {word.confidence}</span>{/if}
    {#if word.note}<span>{word.note}</span>{/if}
    {#each word.alternatives ?? [] as other (other)}<span>Other view: {other}</span>{/each}
  </li>
{/snippet}

<article data-item={item.id}>
  <p class="place"><strong>{why}</strong> <a href="#/read/{item.verse}">{place}</a></p>

  {#if item.kind === 'pieces' || item.kind === 'meaning' || item.kind === 'line'}
    {#if item.kind === 'pieces'}
      <p class="printed" lang="sa">{item.printed}</p>
      {#if mode !== 'correct'}<p class="big" lang="sa">{item.seen}</p>{/if}
    {:else if item.kind === 'line'}
      <p class="printed" lang="sa">{line?.printed}</p>
      {#if mode !== 'correct'}<p class="big" lang="sa">{item.seen.easy}</p>{/if}
    {/if}
    {#if item.kind === 'pieces' || mode !== 'correct'}
      <ul class={{ big: item.kind === 'meaning' }}>{#each words as word, i (i)}{@render analysis(word)}{/each}</ul>
    {/if}
    {#if item.kind !== 'line'}<p class="context">In the line: <span lang="sa">{line?.printed}</span></p>{/if}
  {:else if item.kind === 'clip'}
    <p class="big">{line?.printed}</p>
    {#if item.clip.screen?.result === 'mismatch' && item.clip.screen.heard}<p>The automatic check heard: <span class="heard">{item.clip.screen.heard}</span></p>{/if}
    <Sound src={soundPath(item.clip)} label="Recording of this line" onmissing={(is) => (missing[item.id] = is)} />
  {:else}
    <p class="big">{item.comparison.text}</p>
    <div class="voices">
      {#each item.comparison.options as option (option.voice)}
        <section>
          <h2>{voices[option.voice] ?? option.voice}</h2>
          <Sound src={soundPath(option)} label="{voices[option.voice] ?? option.voice} recording" onmissing={(is) => (missing[option.voice] = is)} />
          {#if mode === 'view'}
            <button type="button" disabled={unheard} onclick={() => onanswer({ verdict: 'approve', choice: option.voice })}>{voices[option.voice] ?? option.voice} is better</button>
          {/if}
        </section>
      {/each}
    </div>
  {/if}

  {#if mode === 'correct'}
    <form onsubmit={saveCorrection}>
      {#if item.kind === 'pieces'}<BreakEditor printed={item.printed} bind:easy />{/if}
      {#if item.kind === 'line' && line}<BreakEditor printed={line.printed} bind:easy />{/if}
      {#if item.kind !== 'pieces'}
        {#each words as word, i (i)}<MeaningEditor bind:parts={parts[i]!} label={word.form} active={active === i} onactive={() => (active = i)} />{/each}
      {/if}
      {#if problem}<p class="problem" role="alert">{problem}</p>{/if}
      <div class="actions">
        <button class="main">Save correction</button>
        <button type="button" onclick={cancel}>Cancel</button>
      </div>
    </form>
  {:else if mode === 'note'}
    <form onsubmit={saveNote}>
      <label for="note">What is wrong?</label>
      <textarea id="note" rows="3" bind:value={note}></textarea>
      {#if problem}<p class="problem" role="alert">{problem}</p>{/if}
      <div class="actions">
        <button class="main">Save note</button>
        <button type="button" onclick={cancel}>Cancel</button>
      </div>
    </form>
  {:else}
    <div class="actions">
      {#if item.kind !== 'voice'}<button type="button" class="main" disabled={unheard} onclick={() => onanswer({ verdict: 'approve' })}>Approve</button>{/if}
      {#if item.kind !== 'voice' && item.kind !== 'clip'}<button type="button" onclick={startCorrecting}>Correct</button>{/if}
      <button type="button" onclick={() => { problem = ''; mode = 'note' }}>{item.kind === 'voice' ? 'Neither is right' : item.kind === 'clip' ? 'Remake it' : 'Leave a note'}</button>
      <button type="button" onclick={onskip}>Skip</button>
    </div>
  {/if}
</article>

<style>
  article { padding: 1.25rem 0; border-block: 1px solid var(--line); overflow-wrap: anywhere; }
  .place { margin-top: 0; color: var(--muted); }
  .place strong { color: var(--ink); margin-right: 0.5rem; }
  .printed { font: 1.25rem/1.5 var(--verse); color: var(--muted); }
  .big { font: 1.75rem/1.45 var(--verse); max-width: none; }
  [lang='sa'], .heard { font-family: var(--verse); }
  .context { color: var(--muted); }
  ul { list-style: none; margin: 1rem 0; padding: 0; }
  li { padding: 0.5rem 0; font: 1rem/1.5 var(--ui); max-width: 40rem; }
  li span { display: block; }
  li .form { font: 1.25rem/1.4 var(--verse); }
  .big .form { font-size: 1.75rem; }
  .whole { font-family: var(--verse); font-size: 1.1rem; }
  .quiet { color: var(--muted); }
  .place a { color: inherit; }
  .voices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr)); gap: 0 2rem; }
  .voices h2 { margin-top: 1rem; }
  .actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1.25rem; }
  button {
    min-height: 2.75rem;
    padding: 0.4rem 1rem;
    border: 1px solid var(--muted);
    border-radius: 6px;
    background: var(--raised);
    cursor: pointer;
  }
  button:disabled { opacity: 0.55; cursor: default; }
  .main { background: var(--ink); border-color: var(--ink); color: var(--paper); font-weight: 600; }
  label { display: block; margin-top: 1rem; }
  textarea {
    display: block;
    width: 100%;
    max-width: 40rem;
    padding: 0.5rem 0.6rem;
    border: 1px solid var(--muted);
    border-radius: 4px;
    background: var(--paper);
    color: var(--ink);
    font: inherit;
  }
  .problem { color: var(--accent); font-weight: 600; }
</style>
