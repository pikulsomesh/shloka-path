<script lang="ts">
  import dayVerses from '../../content/ekadashi/day-verses.json'
  import stories from '../../content/ekadashi/stories.json'
  import type { Line } from '../../content/types'
  import { chosen } from '../almanac/place.svelte'
  import BreakFast from '../ekadashi/BreakFast.svelte'
  import { daysBetween, endingsOf, iskconReason, whenIs, writeDate } from '../ekadashi/calendar'
  import Days from '../ekadashi/Days.svelte'
  import StartReading from '../ekadashi/StartReading.svelte'
  import { ekadashiDays } from '../ekadashi/city-days.svelte'
  import { KEEPS, savedKeeps, saveKeeps, type Keeps } from '../ekadashi/saved'
  import { onArrival } from '../lib/local'
  import { currentDay } from '../ekadashi/today.svelte'
  import Choice from '../lib/Choice.svelte'
  import { findVerse } from '../lib/text'
  import { customs, intentionSources, padma, prayerSources, type Source } from './customs'
  import { fastDays, fastToGuide, partNow, shiftDay, type Part } from './day'
  import Sources from './Sources.svelte'
  import Verse from './Verse.svelte'
  import { t } from '../lib/labels'

  /** The part to open, such as "after". Without one, the part for this moment opens. */
  let { rest }: { rest: string[] } = $props()

  const verses = dayVerses as Record<'intention' | 'prayer', { metre: string; meaning: string; lines: Line[] }>

  interface Story {
    chapter: number
    /** Empty when no story was found. */
    story: string
    custom?: string
    /** Id of the first verse, when the chapter itself is in the app. */
    text?: string
    /** Where the retelling comes from, when it is not the chapter. */
    source?: Source
  }

  /** "from" is how many days after the fasting day a part falls. */
  const parts: { id: Part; title: string; from: number }[] = [
    { id: 'before', title: 'The day before', from: -1 },
    { id: 'morning', title: 'The morning: your intention', from: 0 },
    { id: 'day', title: 'During the day', from: 0 },
    { id: 'night', title: 'The night', from: 0 },
    { id: 'after', title: 'Breaking the fast', from: 1 },
  ]

  const day = currentDay()
  let keeps = $state<Keeps>(savedKeeps())
  $effect(() => saveKeeps(keeps))
  $effect(() => onArrival([KEEPS], () => {
    keeps = savedKeeps()
  }))

  const date = $derived(fastToGuide(day.value, keeps))
  const days = $derived(date ? fastDays(date, keeps) : [])
  const story = $derived(date && (stories as Record<string, Story>)[date.name])
  /** The chapter that tells of this day: with word breaks where it is a text of its own, or else in the whole Padma Purāṇa. */
  const chapter = $derived(story && (story.text && findVerse(story.text) ? `#/read/${story.text}` : `#/book/padma-purana/6/${story.chapter}`))

  /** "is in 12 days", or that it was yesterday, on the day the fast is broken. */
  const heading = $derived.by(() => {
    if (!date) return ''
    if (daysBetween(days.at(-1)!, day.value) > 0) return t('was yesterday')
    return t`is ${whenIs(keeps === 'both' ? date : { ...date, smarta: days[0]!, vaishnava: days[0]! }, day.value)}`
  })

  // Chosen once, when the dates are there, so that a part never closes while someone is reading it.
  let now = $state<Part>()
  $effect.pre(() => {
    if (!now && date) now = parts.find(({ id }) => id === rest[0])?.id ?? partNow(date, keeps, day.value, new Date().getHours())
  })

  const when = (shift: number) => days.map((one) => writeDate(shiftDay(one, shift))).join(t(' or '))
</script>

<p><a class="back" href="#/ekadashi">Back to Ekadashi</a></p>
<h1>Guide for the day</h1>
<p class="quiet">Dates for {chosen.place.name}. <a href="#/ekadashi/city">Change city</a></p>
<p class="quiet" role="status">
  {#if ekadashiDays.state === 'working'}
    Working out the dates for {chosen.place.name} on this device…
  {:else if ekadashiDays.state === 'failed'}
    The dates for {chosen.place.name} could not be worked out. Close the app and open it again, or choose another city.
  {/if}
</p>

{#if date}
  <h2>{t(date.name)} Ekadashi {heading}</h2>
  {#if keeps === 'both'}<Days {date} />{:else}<p>{writeDate(days[0]!)}</p>{/if}
  {#if date.iskcon && keeps !== 'smarta'}
    <p class="quiet">ISKCON temples may fast a day later, on {writeDate(date.iskcon)}. {t(iskconReason)} If you follow them, move each day in this guide by one and take the time to break the fast from your temple.</p>
  {/if}
  <p>
    Ekadashi is the eleventh day of the waxing and the waning moon. It is kept for Viṣṇu, with a fast, reading and prayer.
  </p>
  <p>Families, teachers and temples differ in how they keep it. Follow yours first. Each custom here says where it comes from.</p>

  <p class="actions">
    <StartReading />
    <a href="#/listen/text/vsn">Listen instead</a>
  </p>

  <Choice
    label="Show dates and times for"
    options={[{ value: 'both', label: 'Both' }, { value: 'smarta', label: 'Smarta' }, { value: 'vaishnava', label: 'Vaishnava' }]}
    bind:value={keeps}
  />

  <div class="parts">
    {#each parts as { id, title, from } (id)}
      <details open={id === now}>
        <summary><h2>{title}</h2><span>{when(from)}</span></summary>
        {#if id === 'after'}
          <h3>When, in {chosen.place.name}</h3>
          <BreakFast endings={endingsOf(date).filter(({ tradition }) => keeps === 'both' || keeps === tradition)} dated />
          <p>We calculated these times. If your temple gives another, follow your temple.</p>
        {/if}
        <ul>
          {#each customs[id] as { text, from: sources } (text)}
            <li>{t(text)}<Sources from={sources} /></li>
          {/each}
          {#if id === 'day' && story?.story && story.custom}
            <li>For {t(date.name)}: {t(story.custom)}<Sources from={[story.source ?? padma(story.chapter)]} /></li>
          {/if}
        </ul>
        {#if id === 'morning'}
          <Verse title="Words for the intention" verse={verses.intention} from={intentionSources} />
        {:else if id === 'day'}
          <p class="health"><strong>Your health comes first.</strong> Ask your doctor before fasting if you are ill, pregnant or take medicine.</p>
        {:else if id === 'after'}
          <Verse title="Words for offering the fast" verse={verses.prayer} from={prayerSources} />
        {/if}
      </details>
    {/each}
    {#if story}
      <details>
        <summary><h2>The story of {t(date.name)}</h2></summary>
        {#if story.story}
          <p>{t(story.story)}</p>
          <Sources from={[story.source ?? padma(story.chapter)]} />
        {:else}
          <p>{t(story.custom ?? '')}</p>
        {/if}
        {#if chapter}<p><a href={chapter}>Read the whole chapter in Sanskrit, with meanings</a></p>{/if}
      </details>
    {/if}
  </div>

  <p class="quiet">“Kane” is P. V. Kane’s <cite>History of Dharmaśāstra</cite>, volume 5, which quotes the older books.</p>
  <p class="quiet">
    <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
    Claude wrote this guide, its translations and its retellings from the sources named. No person has checked them yet.
  </p>
{:else if ekadashiDays.state === 'ready'}
  <p>The dates in this copy of the app have run out. Update the app to get more.</p>
{/if}

<style>
  .back { line-height: 2.75rem; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; margin: 1.25rem 0; }
  .actions a { line-height: 3rem; }
  .parts { margin: 1.5rem 0; border-top: 1px solid var(--line); }
  details { padding: 0.5rem 0; border-bottom: 1px solid var(--line); }
  summary { min-height: 2.75rem; padding: 0.4rem 0; cursor: pointer; }
  summary h2 { display: inline; margin: 0; }
  summary span { display: block; padding-left: 1rem; color: var(--muted); }
  h3 { margin-top: 0.75rem; font-size: 1.1rem; }
  ul { max-width: 40rem; margin: 0.75rem 0; padding-left: 1.25rem; }
  li { margin-bottom: 0.9rem; }
  .health { padding: 0.75rem 1rem; border-radius: 0.75rem; background: var(--accent-wash); }
  .quiet { color: var(--muted); }
</style>
