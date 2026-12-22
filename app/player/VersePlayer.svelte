<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import Controls from './Controls.svelte'
  import EarTick from './EarTick.svelte'
  import { repeatCounts, speeds } from './preferences'
  import { playerSession } from './session.svelte'
  import { turnText } from './sound'
  import { couldBeMade, recordedVerse } from './source'
  import { deviceVoice } from '../device-voice/device-voice.svelte'
  import { isMade } from '../device-voice/lines'
  import { offerVoice } from '../device-voice/offer'
  import SoundNote from '../device-voice/SoundNote.svelte'
  import { troubleText } from '../device-voice/words'
  import { t } from '../lib/labels'

  /** Plays one verse by id, for lessons and other pages. It never uses test tones. */
  let { verse }: { verse: string } = $props()

  const session = playerSession()
  const { player } = session
  const item = $derived(recordedVerse(verse))
  const mine = $derived(player.items.length === 1 && player.item?.verse.id === verse)

  function start() {
    if (item) session.startLesson(item)
  }
</script>

{#if !item}
  {#if couldBeMade(verse)}
    <button type="button" class="ask" onclick={() => offerVoice(start)}>Chant this verse</button>
  {:else}
    <p>There is no recording of this verse yet.</p>
  {/if}
{:else}
  <div class="one">
    {#if mine || !player.active}
      <Controls {player} onstart={start} />
    {:else}
      <button onclick={start}>Play this verse</button>
    {/if}
    {#if mine && player.state === 'failed'}<p role="status">{deviceVoice.trouble ? troubleText(deviceVoice.trouble) : t('The sound could not be loaded. Check your connection.')}</p>{/if}
    <Choice
      label="Speed"
      options={speeds.map((value) => ({ value: String(value), label: `${value}×` }))}
      bind:value={() => String(session.preferences.lesson.speed), (value) => session.adjustLesson({ speed: Number(value) })}
    />
    <Choice
      label="Times to hear it"
      options={repeatCounts.map((value) => ({ value: String(value), label: String(value) }))}
      bind:value={() => String(session.preferences.lesson.repeats), (value) => session.adjustLesson({ repeats: Number(value) })}
    />
    <EarTick pause={session.preferences.lesson.pause} onchange={(pause) => session.adjustLesson({ pause })} />
    {#if mine && player.loading && player.state === 'playing' && isMade(item)}<p role="status">This device is making the chanting…</p>{/if}
    {#if mine && player.cue?.kind === 'turn'}<p role="status">{turnText(player.cue)}</p>{/if}
    <SoundNote {item} />
  </div>
{/if}

<style>
  .one { display: grid; gap: 1rem; justify-items: start; }
  p { margin: 0; color: var(--muted); }
  button { min-height: 3.25rem; padding: 0 1.25rem; border: 1px solid var(--accent); border-radius: 1.65rem; background: none; cursor: pointer; }
</style>
