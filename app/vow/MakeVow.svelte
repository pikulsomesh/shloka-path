<script lang="ts">
  import { daysBetween, upcoming, writeDate } from '../ekadashi/calendar'
  import Choice from '../lib/Choice.svelte'
  import { texts } from '../lib/text'
  import { addDays } from '../progress/days'
  import { progress } from '../progress/progress.svelte'
  import { divide } from './vow'
  import { t } from '../lib/labels'

  const MOST = 1000

  let textId = $state(texts[0]!.id)
  let way = $state<'parts' | 'readings'>('parts')
  let count = $state<number | null>(14)
  let intention = $state('')
  let busy = $state(false)
  let failed = $state(false)

  const text = $derived(texts.find(({ id }) => id === textId)!)
  const most = $derived(way === 'parts' ? text.verses.length : MOST)
  const valid = $derived(count !== null && Number.isInteger(count) && count >= 1 && count <= most)

  /** Up to the day before the next Ekadashi, or the one after when that is too close. */
  const ekadashi = $derived(upcoming(progress.today).find(({ smarta }) => daysBetween(progress.today, smarta) >= 5))
  const untilEkadashi = $derived(ekadashi ? daysBetween(progress.today, ekadashi.smarta) : 0)
  const offered = $derived([
    ...(way === 'parts' && ekadashi && untilEkadashi <= most ? [{ count: untilEkadashi, label: t`Until Ekadashi on ${writeDate(ekadashi.smarta)}` }] : []),
    ...(way === 'parts' ? [7, 21, 41] : [11, 41, 108]).filter((each) => each <= most).map((each) => ({ count: each, label: way === 'parts' ? t`${each} days` : t`${each} times` })),
  ])

  const perDay = $derived.by(() => {
    if (!valid || way !== 'parts') return ''
    const sizes = divide(text.verses, count!).map((end, index, ends) => end - (ends[index - 1] ?? -1))
    const [least, largest] = [Math.min(...sizes), Math.max(...sizes)]
    if (largest === 1) return t('1 verse a day.') + ' '
    return (least === largest ? t`${least} verses a day.` : t`${least} to ${largest} verses a day.`) + ' '
  })

  async function start(event: SubmitEvent) {
    event.preventDefault()
    if (!valid) return
    busy = true
    failed = false
    const why = intention.trim()
    try {
      await progress.record({ kind: 'vow', text: textId, way, count: count!, ...(why && { intention: why }) })
    } catch {
      failed = true
    } finally {
      busy = false
    }
  }
</script>

<p class="back"><a href="#/ekadashi">Ekadashi</a></p>
<h1>A reading vow</h1>
<p>Choose a text and how long to stay with it. If you miss a day, the rest simply moves along.</p>

<form onsubmit={start}>
  <label>
    Text
    <select bind:value={textId}>
      {#each texts as each (each.id)}<option value={each.id}>{each.title}</option>{/each}
    </select>
  </label>

  <Choice
    label="How to read it"
    options={[{ value: 'parts', label: 'Once, a part each day' }, { value: 'readings', label: 'All of it, many times' }]}
    bind:value={way}
  />

  <div>
    <label>
      {way === 'parts' ? 'Number of days' : 'Number of readings'}
      <input type="number" inputmode="numeric" min="1" max={most} required bind:value={count} />
    </label>
    <div class="row">
      {#each offered as offer (offer.label)}
        <button type="button" class="progress-button" aria-pressed={count === offer.count} onclick={() => (count = offer.count)}>{offer.label}</button>
      {/each}
    </div>
    <p class="quiet" role="status">
      {#if valid}
        {perDay}If you read every day, the last day is {writeDate(addDays(progress.today, count! - 1), 'short')}.
      {:else}
        Choose a whole number from 1 to {most}.
      {/if}
    </p>
  </div>

  <label>
    Your intention, if you like
    <textarea rows="2" maxlength="300" bind:value={intention}></textarea>
    <span class="quiet">Only you see this. It is saved with your progress, so it is also in any file you export, and it goes to your other devices if you use sync.</span>
  </label>

  <button class="progress-button main" disabled={busy || !valid}>Begin</button>
  {#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}
</form>
<p><a class="family" href="#/vow/family">Share out a reading in your family</a></p>

<style>
  .family { line-height: 2.75rem; }
  .back { margin: 0 0 0.25rem; }
  form { display: grid; gap: 1.5rem; justify-items: start; max-width: 40rem; margin-top: 1.5rem; }
  label { display: grid; gap: 0.4rem; width: 100%; }
  select, input, textarea { width: 100%; min-height: 2.75rem; padding: 0.5rem 0.75rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); font: inherit; }
  input { max-width: 8rem; }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 0.75rem; }
  .quiet { color: var(--muted); }
</style>
