<script lang="ts">
  import { onMount, tick } from 'svelte'
  import Choice from '../lib/Choice.svelte'
  import { t } from '../lib/labels'
  import { dandaAfter } from '../lib/metre'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import Meaning from '../meanings/Meaning.svelte'
  import { verseSource, type Piece } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import '../progress/buttons.css'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import SecondLine from '../reader/SecondLine.svelte'
  import { choices, lengths, savedSitting, saveSitting, sharedSitting, versesOf } from './sitting.svelte'

  let saved = $state.raw(savedSitting())
  let card: HTMLElement

  const view = $derived(settings.view === 'printed' ? 'printed' : 'easy')
  const verses = $derived(versesOf(choices.find(([first]) => first === saved.verse)!))
  const meanings = $derived(verses.flatMap((verse): Piece[] => (verse.meaning ? [[verseSource(verse), verse.meaning]] : [])))
  const others = $derived(choices.filter(([first]) => first !== saved.verse).map(versesOf).filter(({ length }) => length > 0))

  function change(change: Partial<typeof saved>) {
    saved = { ...saved, ...change }
    saveSitting(saved)
  }

  async function choose(verse: string) {
    change({ verse })
    await tick()
    window.scrollTo(0, 0)
    card.focus({ preventScroll: true })
  }

  function start() {
    sharedSitting().start(saved.minutes)
    location.hash = '#/japa/sit/now'
  }

  onMount(() => {
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus({ preventScroll: true })
  })
</script>

<p class="back"><a href="#/japa">Japa</a></p>
<div class="top"><h1>Quiet sitting</h1><ScriptButton /></div>
<p>Read or say the verse, then sit in silence. A soft bell rings at the start and at the end.</p>

<section class="card" bind:this={card} tabindex="-1" aria-label="Meditation verse">
  {#each verses as verse (verse.id)}
    {#each verse.lines as line, i (i)}
      <SanskritLine {line} {view} metre={verse.metre} end={dandaAfter(verse, i)} />
      <SecondLine {line} {view} />
    {/each}
  {/each}
  <p>
    {#each meanings as [source, english] (english)}<Meaning {source} {english} />{' '}{/each}
  </p>
  <TranslationNote of={meanings} />
  <p class="quiet">
    <a href="#/read/{verses[0]?.id}">See the verse</a>
    {#if view === 'easy' && verses.some(({ review }) => review.breaks === 'unreviewed')}<a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}
  </p>
</section>

<Choice
  label="Minutes of silence"
  options={lengths.map((minutes) => ({ value: String(minutes), label: String(minutes) }))}
  bind:value={() => String(saved.minutes), (value) => change({ minutes: Number(value) })}
/>
<p class="buttons">
  <button type="button" class="filled" onclick={start}>Start sitting</button>
  <button type="button" class="progress-button" onclick={() => sharedSitting().ring()}>Hear the bell</button>
</p>
<p class="quiet">Leave this page open and the screen on. Nobody has tried yet whether the last bell rings on a locked phone.</p>

<details>
  <summary>Choose another verse</summary>
  <ul>
    {#each others as [first] (first!.id)}
      <li><button type="button" lang={scripts[settings.script].lang} onclick={() => choose(first!.id)}>{show(first!.lines[0]!.printed)}</button></li>
    {/each}
  </ul>
</details>

<style>
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .back { margin: 0; }
  .back a { display: inline-block; line-height: 2.75rem; }
  section { outline: none; --line-size: 1.45rem; }
  .quiet { color: var(--muted); }
  section .quiet { line-height: 2.75rem; }
  .unreviewed { margin-left: 0.6rem; }
  .buttons { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin: 1.25rem 0 0.75rem; }
  summary { line-height: 2.75rem; cursor: pointer; }
  ul { max-width: 40rem; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  li button { width: 100%; padding: 0.7rem 0; border: 0; background: none; color: var(--ink); font: calc(1.2rem * var(--scale)) / 1.5 var(--script); text-align: start; overflow-wrap: anywhere; cursor: pointer; }
  @media (hover: hover) {
    li button:hover { background: var(--accent-wash); }
  }
</style>
