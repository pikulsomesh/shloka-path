<script lang="ts">
  import { onMount, tick } from 'svelte'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import { holdInView } from '../lib/scroll'
  import { textPanels } from '../lib/plugins'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings, show } from '../lib/settings.svelte'
  import { findVerse, textAt, texts, verseTitle, type Section } from '../lib/text'
  import { lastPlace, placeIn } from './place'
  import Search from './Search.svelte'

  /** Finds a verse of one text: "text" and its id, or the verse that was being read. */
  let { rest }: { rest: string[] } = $props()

  const text = $derived(textAt(rest) ?? texts[0]!)
  const reading = $derived(findVerse(rest[0] ?? '')?.verse.id ?? placeIn(text.id) ?? lastPlace()?.id)
  const now = $derived.by(() => {
    const found = findVerse(reading ?? '')
    return found?.text === text ? { id: found.verse.id, title: verseTitle(found.verse, text.sections.find(({ verses }) => verses.includes(found.verse))!) } : undefined
  })

  /** Long sections get a button at every tenth verse. */
  const jumps = ({ verses }: Section) => (verses.length > 20 ? verses.filter(({ number }) => number && number % 10 === 1) : [])
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'center' })

  onMount(() => {
    const id = findVerse(rest[0] ?? '')?.verse.id
    if (!id || history.state?.place) return
    void tick().then(() => {
      const row = document.getElementById(id)
      if (row) void holdInView(row, innerHeight / 3)
    })
  })
</script>

<div class="head"><h1>{text.title}</h1><ScriptButton /></div>
<LanguageTag language={text.language} />
{#each textPanels as { component: Panel }, i (i)}<Panel {text} />{/each}
<p>
  {#if now}<a class="filled" href="#/read/{now.id}">Continue: {now.title}</a>
  {:else}<a class="filled" href="#/read/{text.verses[0]!.id}">Start reading</a>{/if}
</p>
<Search />

{#each text.sections as section (section.id)}
  {#if text.sections.length > 1}<h2 id="list-{section.id}">{section.title}</h2>{/if}
  {#if jumps(section).length > 0}
    <p class="jumps">{#each jumps(section) as verse (verse.id)}<button type="button" onclick={() => jump(verse.id)} aria-label="Go to verse {verse.number}">{verse.number}</button>{/each}</p>
  {/if}
  <ol data-script={settings.script} aria-label={section.title}>
    {#each section.verses as verse, i (verse.id)}
      <li id={verse.id}>
        <a href="#/read/{verse.id}" aria-current={now?.id === verse.id ? 'true' : undefined}>
          <span class="number">{verse.number ?? i + 1}</span>
          <span class="line" lang="sa">{show(verse.lines[0]!.printed)}</span>
        </a>
      </li>
    {/each}
  </ol>
{/each}
<p class="end"><a class="back" href="#/read">All books</a> <a class="go" href="#/print/{text.id}">Print or save as PDF</a></p>

<style>
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  h2 { margin-bottom: 0.25rem; }
  ol { list-style: none; margin: 0; padding: 0; }
  li { border-bottom: 1px solid var(--line); }
  li a { display: flex; align-items: baseline; gap: 0.75rem; padding: 0.5rem 0.25rem; color: var(--ink); text-decoration: none; }
  li a[aria-current] { background: var(--accent-wash); border-radius: 0.5rem; }
  .number { flex: none; min-width: 2.25rem; color: var(--muted); font-variant-numeric: tabular-nums; }
  .line { min-width: 0; overflow: hidden; font: 1.2rem/1.7 var(--script); text-overflow: ellipsis; white-space: nowrap; }
  .jumps { display: flex; flex-wrap: wrap; gap: 0.5rem; max-width: none; }
  .jumps button { min-width: 2.75rem; min-height: 2.75rem; border: 1px solid var(--line); border-radius: 1.4rem; background: var(--raised); cursor: pointer; }
  .end { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-top: 1.5rem; }
  .end a { line-height: 2.75rem; text-decoration: none; }
  @media (hover: hover) {
    li a:hover { background: var(--accent-wash); }
  }
</style>
