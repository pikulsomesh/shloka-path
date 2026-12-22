<script lang="ts">
  import Meaning from '../meanings/Meaning.svelte'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import { onMount, tick, untrack } from 'svelte'
  import { nameOfDay } from '../daily/name'
  import Choice from '../lib/Choice.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { progress } from '../progress/progress.svelte'
  import '../progress/buttons.css'
  import Search from '../reader/Search.svelte'
  import { BEADS, japa, repeated, rounds } from './count.svelte'
  import { findItem, keyOf, suggestions, type Item } from './item'
  import ItemText from './ItemText.svelte'
  import { t } from '../lib/labels'

  /** What the address names, or nothing. */
  let { key }: { key: string } = $props()

  const LONGEST_LIST = 12

  const item = $derived(japa.item)
  const count = $derived(japa.beads(item.key))
  const done = $derived(rounds(item.key))
  const others = $derived(
    [...new Set([...repeated(), nameOfDay(progress.today).key, ...suggestions])]
      .filter((other) => other !== item.key)
      .flatMap((other) => findItem(other) ?? [])
      .slice(0, LONGEST_LIST),
  )
  const canVibrate = 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches

  let removed = $state.raw<{ key: string; count: number } | null>(null)
  let chosen: HTMLElement
  let opened = false

  const inRounds = (number: number) => (number === 1 ? t('1 round') : t`${number} rounds`)

  function about(other: Item): string {
    const beads = japa.beads(other.key)
    const { all } = rounds(other.key)
    return [
      other.name ? t`Name ${other.name}` : '',
      other.key === nameOfDay(progress.today).key ? t('Name of the day') : '',
      all > 0 ? inRounds(all) : '',
      beads > 0 ? t`${beads} of ${BEADS} counted` : '',
    ].filter(Boolean).join(' · ')
  }

  $effect.pre(() => {
    if (key) untrack(() => japa.choose(key))
  })

  // After a choice from the list below, the learner is taken up to what they chose.
  $effect(() => {
    void key
    if (opened) {
      tick().then(() => {
        window.scrollTo(0, 0)
        chosen.focus({ preventScroll: true })
      })
    }
    opened = true
  })

  onMount(() => {
    japa.refresh()
    void japa.settle(item.key)
  })

  function startAgain() {
    removed = { key: item.key, count }
    japa.takeBack(item.key, count)
  }

  function putBack() {
    if (removed) japa.putBack(removed.key, removed.count)
    removed = null
  }
</script>

<svelte:window onstorage={() => japa.refresh()} />

<div class="top"><h1>Japa</h1><ScriptButton /></div>
<p>Repeat a name or a line {BEADS} times. Tap anywhere on the counting screen each time you say it.</p>

<section class="card" bind:this={chosen} tabindex="-1" aria-label="What you repeat">
  <ItemText {item} />
  {#if item.meaning && item.source}<p><Meaning source={item.source} english={item.meaning} /></p><TranslationNote of={[[item.source, item.meaning]]} />{/if}
  <p class="quiet">
    <a href="#/read/{item.verse.id}{item.name ? `/${item.name}` : ''}">{item.name ? `Name ${item.name} in its verse` : 'See the verse'}</a>
    {#if item.line && settings.view !== 'printed' && item.verse.review.breaks === 'unreviewed'}
      <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
    {/if}
  </p>
  <p><a class="filled" href="#/japa/count">{count > 0 ? `Continue from ${count}` : 'Start counting'}</a></p>
  {#if done.all > 0}<p data-testid="rounds">{inRounds(done.today)} today, {done.all} in all.</p>{/if}
  {#if japa.failed}<p role="alert">A finished round could not be saved on this device. It is kept, and will be tried again.</p>{/if}
  {#if count > 0}
    <p><button type="button" class="progress-button" onclick={startAgain}>Start this round again</button></p>
  {/if}
  <div role="status">
    {#if removed?.key === item.key && count === 0}
      <p>{removed.count} taken off. <button type="button" class="progress-button" onclick={putBack}>Put them back</button></p>
    {/if}
  </div>
</section>

{#if canVibrate}
  <Choice
    label="Vibrate at each count, and longer at the end of a round"
    options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]}
    bind:value={() => (japa.vibrate ? 'on' : 'off'), (value) => japa.setVibrate(value === 'on')}
  />
{/if}

<p><a class="other" href="#/offering">Say the thousand names, one by one</a><br /><a class="other" href="#/japa/sit">Sit in silence with a meditation verse</a></p>

<h2>Repeat something else</h2>
<Search label="Find a name or a line" address={(hit) => `#/japa/${keyOf(hit)}`} />
<ul>
  {#each others as other (other.key)}
    {const note = $derived(about(other))}
    <li>
      <a href="#/japa/{other.key}">
        <span class="sanskrit" lang={scripts[settings.script].lang}>{show(other.roman)}</span>
        {#if note}<span class="quiet">{note}</span>{/if}
      </a>
    </li>
  {/each}
</ul>
<p class="quiet">Finished rounds are part of your progress and count as a day of practice. A round you have not finished stays on this device.</p>

<style>
  .other { display: inline-block; line-height: 2.75rem; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  section { outline: none; }
  .quiet { color: var(--muted); }
  section .quiet { line-height: 2.75rem; }
  .unreviewed { margin-left: 0.6rem; }
  ul { max-width: 40rem; margin: 0.5rem 0 1.5rem; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  li a { display: grid; gap: 0.1rem; padding: 0.7rem 0; color: var(--ink); text-decoration: none; }
  li .quiet { font-size: 0.9rem; }
  .sanskrit { font: 1.35rem/1.5 var(--script); overflow-wrap: anywhere; }
  @media (hover: hover) {
    li a:hover { background: var(--accent-wash); }
  }
</style>
