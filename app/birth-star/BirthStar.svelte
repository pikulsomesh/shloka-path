<script lang="ts">
  import '../progress/buttons.css'
  import { tick } from 'svelte'
  import CitySearch from '../almanac/CitySearch.svelte'
  import type { ListedCity } from '../almanac/cities'
  import { birthStar, FIRST_DATE, type Answer, type ClockDoubt, type Reading } from './birth'
  import { kept } from './saved.svelte'
  import { fullName, quarterName, starName, starOf, stars } from './stars'
  import StarVerse from './StarVerse.svelte'
  import { writeTime } from '../lib/dates'
  import { t } from '../lib/labels'

  const MINUTE = 60_000
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  let date = $state('')
  let time = $state('')
  let unknown = $state(false)
  let city = $state.raw<ListedCity | null>(null)
  let problem = $state('')
  let result = $state.raw<{ answer: Answer; city: ListedCity; date: string } | null>(null)
  let heading = $state<HTMLElement>()
  let knownStar = $state('')
  let knownQuarter = $state('')

  kept.refresh()

  /** An answer never stands beside details it was not worked out from. */
  const changed = () => {
    result = null
    problem = ''
  }

  async function find(event: SubmitEvent) {
    event.preventDefault()
    result = null
    problem = !date ? t('Enter your date of birth.')
      : date < FIRST_DATE || date > today ? t('Enter a date from 1910 to today.')
      : !time && !unknown ? t('Enter your time of birth, or tick the box if you don’t know it.')
      : !city ? t('Choose your place of birth from the list.')
      : ''
    if (problem || !city) return
    result = { answer: birthStar(date, unknown ? undefined : time, city.timeZone), city, date }
    await tick()
    heading?.focus()
  }

  const clock = (at: number, zone: string) => writeTime(at, { timeZone: zone, hour: 'numeric', minute: '2-digit' })
  const when = (at: number, zone: string) =>
    writeTime(at, { timeZone: zone, month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  const isOn = (at: number, day: string, zone: string) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(at) === day

  function offset(minutes: number): string {
    const size = Math.abs(minutes)
    const parts = [size >= 60 && `${Math.floor(size / 60)} h`, size % 60 && t`${size % 60} min`].filter(Boolean).join(' ')
    return minutes === 0 ? t('the same as UTC') : minutes > 0 ? t`${parts} ahead of UTC` : t`${parts} behind UTC`
  }

  // labels
  const doubts: Record<ClockDoubt, string> = {
    kolkata: 'Kolkata kept its own clock until 1948. If your time was read from it',
    mumbai: 'Mumbai kept its own clock until 1955. If your time was read from it',
    'hour-less': 'Records of clock changes before 1970 have gaps. If the clocks were an hour behind what we used',
    'hour-more': 'Records of clock changes before 1970 have gaps. If the clocks were an hour ahead of what we used',
  }

  /** Only births in the state around it are likely to have been timed by a city's own clock. */
  const clockOf: Partial<Record<ClockDoubt, string>> = { kolkata: 'West Bengal', mumbai: 'Maharashtra' }

  /** The nearer edge of the quarter, when the time of birth is close to it. */
  function edge(reading: Reading) {
    const [before, after] = [reading.at - reading.from, reading.to - reading.at]
    const near = Math.min(before, after)
    if (near > 15 * MINUTE) return null
    return { minutes: Math.max(1, Math.round(near / MINUTE)), before: before < after, quarter: (reading.quarter + (before < after ? 107 : 1)) % 108 }
  }

  const known = $derived(knownStar === '' ? null : Number(knownStar))
</script>

{#snippet keep(quarter: number)}
  <p>
    {#if kept.quarter === quarter}
      <span role="status">Kept on this device.</span> <button type="button" class="progress-button" onclick={() => (kept.quarter = null)}>Forget it</button>
    {:else}
      <button type="button" class="progress-button" onclick={() => (kept.quarter = quarter)}>Keep this star on this device</button>
    {/if}
  </p>
{/snippet}

{#snippet reader(reading: Reading, zone: string, region: string)}
  {const close = $derived(edge(reading))}
  <StarVerse quarter={reading.quarter} />
  <h3>How sure is this?</h3>
  <ul>
    {#if close}
      <li>
        <strong>This is close to a change.</strong> The moon {close.before ? 'entered this quarter' : 'left this quarter'} about
        {close.minutes} {close.minutes === 1 ? 'minute' : 'minutes'} {close.before ? 'before' : 'after'} your time of birth. If
        your time is a little off, it could be {fullName(close.quarter)}.
      </li>
    {/if}
    <li>This quarter lasted from {when(reading.from, zone)} to {when(reading.to, zone)}. Any time of birth between those gives the same verse.</li>
    <li>{starName(reading.quarter)} lasted from {when(reading.star.from, zone)} to {when(reading.star.to, zone)}.</li>
    <li>We took the clocks there to be {offset(reading.ahead)} on that date, with any summer time.</li>
    {#each reading.clocks.filter(({ why }) => region.startsWith(clockOf[why] ?? '')) as { why, quarter } (why)}<li>{t(doubts[why])}, it would be {fullName(quarter)}.</li>{/each}
    {#each reading.others as { name, quarter } (name)}<li>A calendar that uses the {name} ayanamsa gives {fullName(quarter)}.</li>{/each}
  </ul>
{/snippet}

<p>Enter when and where you were born. The app works out your star and the verse that goes with it.</p>

{#if kept.quarter !== null && !result}
  <section class="card" aria-labelledby="kept-star">
    <h2 id="kept-star">{fullName(kept.quarter)}</h2>
    <StarVerse quarter={kept.quarter} />
    <button type="button" class="progress-button" onclick={() => (kept.quarter = null)}>Forget this star</button>
  </section>
{/if}

<form onsubmit={find} novalidate>
  <label for="birth-date">Date of birth</label>
  <input id="birth-date" type="date" min={FIRST_DATE} max={today} bind:value={date} onchange={changed} autocomplete="off" />
  <label for="birth-time">Time of birth</label>
  <input id="birth-time" type="time" bind:value={time} onchange={changed} disabled={unknown} autocomplete="off" />
  <label class="check"><input type="checkbox" bind:checked={unknown} onchange={changed} /> I don’t know the time</label>
  {#if city}
    <p class="place">
      <span>Place of birth: <strong>{city.name}</strong>, {city.region}</span>
      <button type="button" class="progress-button" onclick={() => { city = null; changed() }}>Change place</button>
    </p>
  {:else}
    <CitySearch
      label="Place of birth" onchoose={(chosen) => { city = chosen; changed() }}
      advice="Choose a larger city in the same state or time zone. The star will be the same."
    />
  {/if}
  <p class="problem" role="alert">{problem}</p>
  <button type="submit" class="filled">Find my star</button>
  <p class="quiet">Your details stay on this device. They are not saved or sent anywhere.</p>
</form>

{#if result}
  {const { answer, city, date } = $derived(result)}
  {const zone = $derived(city.timeZone)}
  <section class="card" aria-labelledby="star-result">
    {#if answer.kind === 'known'}
      <h2 id="star-result" tabindex="-1" bind:this={heading}>{fullName(answer.reading.quarter)}</h2>
      <p class="quiet">Also called {stars[starOf(answer.reading.quarter)]!.also}</p>
      {@render reader(answer.reading, zone, city.region)}
      {@render keep(answer.reading.quarter)}
    {:else if answer.kind === 'twice'}
      <h2 id="star-result" tabindex="-1" bind:this={heading}>Two answers are possible</h2>
      <p>The clocks in {city.name} were put back that night, so they showed this time twice.</p>
      {#each answer.readings as reading, i (i)}
        <h3>{i === 0 ? 'The first time' : 'The second time'}: {fullName(reading.quarter)}</h3>
        <StarVerse quarter={reading.quarter} />
      {/each}
    {:else if answer.kind === 'skipped'}
      <h2 id="star-result" tabindex="-1" bind:this={heading}>Please check the time</h2>
      <p>The clocks in {city.name} were moved forward past this time, so it never showed there on that date.</p>
    {:else}
      {const names = $derived([...new Set(answer.stays.map(({ quarter }) => starName(quarter)))])}
      <h2 id="star-result" tabindex="-1" bind:this={heading}>{names.join(t(' or '))}</h2>
      <p>
        {names.length === 1
          ? 'The star was the same all day. The quarter depends on the time of birth.'
          : 'The star changed that day, so it depends on the time of birth.'}
        Even “morning” or “evening” may be enough to tell. These are times in {city.name}.
      </p>
      <ul class="day">
        {#each answer.stays as { quarter, from, to } (quarter)}
          <li>
            <details>
              <summary>
                <strong>{fullName(quarter)}</strong>
                <span class="quiet">
                  {isOn(from, date, zone) ? `from ${clock(from, zone)}` : 'from the start of the day'}
                  {isOn(to, date, zone) ? `to ${clock(to, zone)}` : 'to the end of the day'}
                </span>
              </summary>
              <StarVerse {quarter} />
              {@render keep(quarter)}
            </details>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
{/if}

<details class="more">
  <summary>I already know my star</summary>
  <label for="known-star">Star</label>
  <select id="known-star" bind:value={knownStar}>
    <option value="">Choose a star</option>
    {#each stars as { name, also }, i (name)}<option value={String(i)}>{t(name)} ({also})</option>{/each}
  </select>
  <label for="known-quarter">Quarter (pada)</label>
  <select id="known-quarter" bind:value={knownQuarter}>
    <option value="">I don’t know</option>
    {#each [0, 1, 2, 3] as i (i)}<option value={String(i)}>{quarterName(i)}</option>{/each}
  </select>
  {#if known !== null}
    {#each knownQuarter === '' ? [0, 1, 2, 3] : [Number(knownQuarter)] as i (i)}
      <h3>{fullName(known * 4 + i)}</h3>
      <StarVerse quarter={known * 4 + i} />
      {#if knownQuarter !== ''}{@render keep(known * 4 + i)}{/if}
    {/each}
  {/if}
</details>

<details class="more">
  <summary>How this works</summary>
  <p>
    Your birth star (nakṣatra) is the one of 27 parts of the sky where the moon stood when you were born. Each has four
    quarters (pada). The start of the first star is set by the Lahiri ayanamsa, which most Indian almanacs use.
  </p>
  <p>
    Some temples and families follow an older kind of almanac, called vākya, which can differ by hours. If your family told
    you your star, keep to that.
  </p>
  <p>
    27 stars with four quarters make 108, one for each of the 107 verses of names and the vanamālī verse after them. This is a popular
    custom. It is not in the Mahābhārata, and nothing about your life is predicted here.
    <a class="within" href="https://hindutone.com/pooja-slokas-and-mantras/vishnu-sahasranama-the-sacred-thousand-names-of-lord-vishnu-and-nakshatra-based-chanting/">Where we found it</a>.
    Some books number the verses differently.
  </p>
</details>

<style>
  label { display: block; margin-top: 1rem; font-weight: 600; }
  select { width: 100%; max-width: 26rem; margin-top: 0.3rem; }
  input:not([type='checkbox']) { width: 100%; max-width: 26rem; min-height: 3rem; margin-top: 0.3rem; padding: 0 0.9rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); font: inherit; }
  input:disabled { opacity: 0.6; }
  .check { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; margin-top: 0.25rem; font-weight: 400; }
  .check input { width: 1.4rem; height: 1.4rem; accent-color: var(--accent); }
  .place { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; max-width: 26rem; margin: 1rem 0 0; }
  .problem { margin: 0.75rem 0; color: var(--accent); font-weight: 600; }
  .quiet { color: var(--muted); }
  .card { margin: 1.5rem 0; padding: 1.1rem; border: 1px solid var(--line); border-radius: var(--edge); background: var(--raised); }
  .card h2:focus { outline: none; }
  h3 { margin: 1.25rem 0 0; }
  .card ul:not(.day) { padding-left: 1.2rem; }
  .card li { margin: 0.4rem 0; }
  .day { list-style: none; padding: 0; }
  .day li { border-top: 1px solid var(--line); margin: 0; }
  summary { min-height: 2.75rem; padding: 0.6rem 0; cursor: pointer; }
  .more { border-top: 1px solid var(--line); }
  .more summary { font-weight: 600; }
</style>
