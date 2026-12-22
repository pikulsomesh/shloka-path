<script lang="ts">
  import './buttons.css'
  import { findItem } from '../japa/item'
  import { writeTime } from '../lib/dates'
  import { t } from '../lib/labels'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { texts } from '../lib/text'
  import { ITEM as OFFERING } from '../offering/place.svelte'
  import { addDays } from './days'
  import type { Day } from './format'
  import { progress } from './progress.svelte'
  import { comingBack, known, practiceDays, readingsOf, roundsByItem, weeksUntil } from './reached'
  import { findWord, lessonFor } from './verses'

  let {}: { rest: string[] } = $props()

  const WEEKS = 5
  const DAYS_AHEAD = 7
  const LONGEST_LIST = 8

  const events = $derived(progress.saved.events)
  const days = $derived(practiceDays(events, progress.today))
  const practised = $derived(new Set(days))
  const weeks = $derived(weeksUntil(progress.today, WEEKS))
  const inWeeks = $derived(weeks.flat().filter((day) => practised.has(day)).length)

  const learnt = $derived(
    texts
      .map((text) => {
        const verses = text.verses.filter(({ id }) => lessonFor(id))
        return { text, all: verses.length, ...known(progress.done, verses) }
      })
      .filter(({ byHeart, begun }) => byHeart + begun > 0),
  )
  const readings = $derived(texts.map((text) => ({ text, ...readingsOf(events, text) })).filter(({ whole, inParts }) => whole + inParts > 0))
  const rounds = $derived(roundsByItem(events))
  const offerings = $derived(rounds.find(({ item }) => item === OFFERING)?.rounds ?? 0)
  const japa = $derived(rounds.flatMap(({ item: key, rounds }) => { const item = findItem(key); return item ? [{ item, rounds }] : [] }))
  const allRounds = $derived(japa.reduce((sum, { rounds }) => sum + rounds, 0))

  const coming = $derived(comingBack(events, progress.today, { word: findWord, verse: lessonFor }))
  const now = $derived(coming.find(({ day }) => day === progress.today))
  const ahead = $derived(coming.filter(({ day }) => day > progress.today))
  const soon = $derived(ahead.filter(({ day }) => day <= addDays(progress.today, DAYS_AHEAD)))
  const nothingSoon = $derived(soon.length === 0 ? ahead[0] : undefined)

  const count = (number: number, one: string, many: (number: number) => string) => (number === 1 ? one : many(number))
  const inDays = (number: number) => count(number, t('1 day'), (n) => t`${n} days`)
  const inRounds = (number: number) => count(number, t('1 round'), (n) => t`${n} rounds`)
  const inWords = (number: number) => count(number, t('1 word'), (n) => t`${n} words`)
  const inVerses = (number: number) => count(number, t('1 verse'), (n) => t`${n} verses`)
  const what = ({ words, verses }: { words: number; verses: number }) =>
    [words > 0 && inWords(words), verses > 0 && inVerses(verses)].filter(Boolean).join(', ')

  const write = (day: Day, options: Intl.DateTimeFormatOptions) => writeTime(new Date(day), { timeZone: 'UTC', ...options })
  const longDay = (day: Day) => write(day, { month: 'long', day: 'numeric', year: 'numeric' })
  const comingDay = (day: Day) => (day === addDays(progress.today, 1) ? t('Tomorrow') : write(day, { weekday: 'long', month: 'long', day: 'numeric' }))
</script>

<p class="back"><a href="#/practise">Practise</a></p>
<h1>How far you have come</h1>

{#if progress.state === 'loading'}
  <!-- Drawn once the history has been read, so that nobody sees an empty page first. -->
{:else if days.length === 0}
  <p>The verses you learn, the days you practise, your readings and your japa rounds will gather here.</p>
  <p><a class="progress-button main" href="#/practise">Practise</a></p>
{:else}
  {#if learnt.length > 0}
    <section aria-labelledby="learnt">
      <h2 id="learnt">Verses you know by heart</h2>
      <ul>
        {#each learnt as { text, all, byHeart, begun } (text.id)}
          <li>
            <div class="row"><span id="learnt-{text.id}">{text.title}</span><span class="quiet">{byHeart} of {all}</span></div>
            <progress max={all} value={byHeart} aria-labelledby="learnt-{text.id}"></progress>
            {#if begun > 0}<span class="quiet">{begun} more begun</span>{/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <section aria-labelledby="days">
    <h2 id="days">Days of practice</h2>
    <p><strong>{inDays(days.length)}</strong> since {longDay(days[0]!)}</p>
    <div class="weeks" role="img" aria-label="Days of practice in the last five weeks: {inWeeks}">
      {#each weeks[0]! as day (day)}<span class="weekday">{write(day, { weekday: 'short' })}</span>{/each}
      {#each weeks.flat() as day (day)}
        <span class={['day', { practised: practised.has(day), today: day === progress.today, ahead: day > progress.today }]}>{Number(day.slice(8))}</span>
      {/each}
    </div>
    <p class="quiet">The last five weeks. A filled day is one when you learnt, read or did japa.</p>
  </section>

  {#if readings.length > 0}
    <section aria-labelledby="readings">
      <h2 id="readings">Full readings</h2>
      <ul>
        {#each readings as { text, whole, inParts } (text.id)}
          <li class="row">
            <span>{text.title}</span>
            <span class="quiet">{[whole > 0 && whole, inParts > 0 && t`${inParts} in daily parts`].filter(Boolean).join(', ')}</span>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if allRounds + offerings > 0}
    <section aria-labelledby="japa">
      <h2 id="japa">Japa</h2>
      {#if allRounds > 0}<p><strong>{inRounds(allRounds)}</strong> of 108</p>{/if}
      <ul>
        {#each japa.slice(0, LONGEST_LIST) as { item, rounds } (item.key)}
          <li><a class="row" href="#/japa/{item.key}"><span class="sanskrit" lang={scripts[settings.script].lang}>{show(item.roman)}</span><span class="quiet">{inRounds(rounds)}</span></a></li>
        {/each}
        {#if offerings > 0}
          <li><a class="row" href="#/offering"><span>The names, one by one</span><span class="quiet">{offerings}</span></a></li>
        {/if}
      </ul>
    </section>
  {/if}

  <section aria-labelledby="next">
    <h2 id="next">What comes back next</h2>
    {#if now}
      <div class="buttons">
        {#if now.words > 0}<a class="progress-button main" href="#/practise/review">Review {inWords(now.words)}</a>{/if}
        {#if now.verses > 0}<a class={['progress-button', now.words === 0 && 'main']} href="#/by-heart">Say {inVerses(now.verses)} again</a>{/if}
      </div>
    {/if}
    {#if soon.length > 0}
      <ul>
        {#each soon as each (each.day)}<li class="row"><span>{comingDay(each.day)}</span><span class="quiet">{what(each)}</span></li>{/each}
      </ul>
    {:else if nothingSoon}
      <p>Next: {comingDay(nothingSoon.day)}, {what(nothingSoon)}</p>
    {:else if !now}
      <p>Nothing is waiting. Difficult words and verses you know by heart come back after 1, 3, 7, 14 and 30 days.</p>
    {/if}
  </section>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  section { max-width: 40rem; }
  h2 { margin-bottom: 0.5rem; }
  ul { list-style: none; margin: 0.5rem 0; padding: 0; border-top: 1px solid var(--line); }
  li { padding: 0.6rem 0; border-bottom: 1px solid var(--line); }
  li:has(a) { padding: 0; }
  .row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 1rem; }
  a.row { padding: 0.6rem 0; color: var(--ink); text-decoration: none; }
  .row > :first-child { min-width: 0; overflow-wrap: anywhere; }
  .sanskrit { font: 1.25rem/1.5 var(--script); }
  .quiet { color: var(--muted); }
  progress { display: block; width: 100%; height: 0.6rem; margin: 0.35rem 0; accent-color: var(--action); }
  .weeks { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.35rem; max-width: 24rem; margin: 1rem 0; text-align: center; }
  .weekday { overflow: hidden; color: var(--muted); font-size: 0.75rem; }
  .day { border: 2px solid transparent; border-radius: 0.6rem; color: var(--muted); font-size: 0.9rem; line-height: 2.1rem; }
  .practised { background: var(--action); color: var(--on-action); font-weight: 600; }
  .today { border-color: var(--ink); }
  .ahead:not(.practised) { opacity: 0.45; }
  .buttons { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 0.75rem 0; }
  @media (forced-colors: active) { .practised { outline: 2px solid; } }
</style>
