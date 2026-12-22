<script lang="ts">
  import { untrack } from 'svelte'
  import Choice from '../lib/Choice.svelte'
  import { playerKeys } from './keys'
  import { dandaAfter } from '../lib/metre'
  import LanguageTag from '../lib/LanguageTag.svelte'
  import Shelf from '../lib/Shelf.svelte'
  import { noteText } from '../lib/shelves.svelte'
  import TextOptions from '../lib/TextOptions.svelte'
  import { findText, findVerse } from '../lib/text'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import { describeRange } from './catalog'
  import Controls from './Controls.svelte'
  import EarTick from './EarTick.svelte'
  import ListEditor from './ListEditor.svelte'
  import Meanings from './Meanings.svelte'
  import SpokenTick from './SpokenTick.svelte'
  import { pauses, repeatCounts, sleepTimes, speeds, type ChoiceKind } from './preferences'
  import { playerSession, ready, sets, texts } from './session.svelte'
  import { catalog } from './source'
  import { turnText } from './sound'
  import { voices } from '../voice/voices.svelte'
  import { deviceVoice } from '../device-voice/device-voice.svelte'
  import { isMade } from '../device-voice/lines'
  import { offerVoice } from '../device-voice/offer'
  import SoundNote from '../device-voice/SoundNote.svelte'
  import { troubleText } from '../device-voice/words'
  import { t } from '../lib/labels'

  /** #/listen/vsn-names-5 opens with that verse chosen, #/listen/text/gita with that text, and #/listen/now as it was left. */
  let { rest }: { rest: string[] } = $props()
  const verse = $derived(rest[0])

  const session = playerSession()
  const { player } = session
  const sections = [...new Set(catalog.items.map((item) => item.verse.section))]

  $effect(() => {
    const text = verse === 'text' && findText(rest[1])
    if (!text) return
    untrack(() => {
      const { kind, text: before } = session.preferences
      if (kind !== 'whole' || before !== text.id) session.chooseText(text.id)
      noteText(text.id)
    })
  })

  $effect(() => {
    if (verse && catalog.items.some((item) => item.verse.id === verse)) {
      untrack(() => {
        const { kind, from } = session.preferences
        if (kind !== 'one' || from !== verse) session.choose(verse, verse, 'one')
      })
    }
  })

  const choices = $derived(session.preferences)
  const how = $derived(session.how)
  const shown = $derived(player.active ? player.item : (session.playable[session.place] ?? session.chosen[0]))
  const verseShown = $derived(shown && findVerse(shown.verse.id)?.verse)

  const label = $derived(session.place > 0 ? t('Continue') : t('Play'))
  const minutes = $derived(session.length === undefined ? undefined : Math.max(1, Math.round(session.length / 60)))

  const kinds: { value: ChoiceKind; label: string }[] = [
    { value: 'whole', label: 'Whole text' },
    { value: 'one', label: 'One verse' },
    { value: 'ten', label: 'A set of ten' },
    { value: 'range', label: 'Any range' },
    { value: 'list', label: 'A list' },
  ]
</script>

<svelte:window onkeydown={(event) => playerKeys(event, player, () => session.start())} />

{#snippet verses()}
  {#each sections as section (section)}
    <optgroup label={section}>
      {#each catalog.items.filter((item) => item.verse.section === section) as { verse } (verse.id)}
        <option value={verse.id}>{verse.label}</option>
      {/each}
    </optgroup>
  {/each}
{/snippet}

<h1>Listen</h1>

{#if catalog.items.length === 0}
  <p>There are no verses to play yet.</p>
{:else}
  <div class="page">
    <section class="stage" aria-label="Now playing">
      {#if shown && verseShown}
        <p class="where">
          <strong>{describeRange(shown.verse, shown.verse)}</strong>
          <LanguageTag language={findText(shown.verse.text.id)!.language} />
          {#if player.active}
            <span data-testid="place">
              {player.index + 1} of {player.items.length}{player.options.repeats > 1 ? `, time ${player.round} of ${player.options.repeats}` : ''}
            </span>
          {:else if minutes && session.playable.length > 0}
            <span>About {minutes} {minutes === 1 ? 'minute' : 'minutes'}{session.place > 0 ? ' left' : ''}</span>
          {/if}
          <span class="script"><ScriptButton /></span>
        </p>
        <div class="verse">
          {#each verseShown.lines as line, index (index)}
            <div class={{ now: player.active && player.cue?.kind !== 'gap' && player.cue?.line === index }}>
              <SanskritLine {line} view="easy" metre={verseShown.metre} end={dandaAfter(verseShown, index) || undefined} />
            </div>
          {/each}
        </div>
      {/if}
      <p class="turn" role="status">
        {#if player.state === 'failed'}
          {deviceVoice.trouble ? troubleText(deviceVoice.trouble) : t('The sound could not be loaded. Check your connection, then press Play.')}
        {:else if player.state === 'finished'}
          Finished.
        {:else if player.state === 'asleep'}
          Stopped by the sleep timer.
        {:else if player.state === 'playing' && player.loading}
          {isMade(player.item) ? t('This device is making the chanting…') : t('Loading the sound…')}
        {:else if player.active && player.cue?.kind === 'turn'}
          {turnText(player.cue)}
        {/if}
      </p>
      <div class="play"><Controls {player} {label} onstart={() => session.start()} disabled={session.playable.length === 0} /></div>
      {#if !player.active && session.place > 0}
        <button type="button" class="quiet" onclick={() => session.start(0)}>Start from the beginning</button>
      {:else if !player.active && choices.kind !== 'whole'}
        <button type="button" class="quiet" onclick={() => session.playWhole()}>Play the whole {texts[0]?.title}</button>
      {/if}
      <a class="drive" href="#/drive">Drive mode</a>
      <div class="notes">
        {#if catalog.placeholder && shown && !shown.voice && !isMade(shown)}
          <p>The chanting has not been made yet. You will hear soft test tones, one for each syllable.</p>
        {:else if session.playable.length > 0 && shown}
          <SoundNote item={shown} />
        {/if}
        {#if session.playable.length === 0}
          <p>There is no chanting for this yet.</p>
        {:else if session.missing > 0}
          <p>{session.missing} {session.missing === 1 ? 'line has' : 'lines have'} no sound yet and will be passed over.</p>
        {/if}
        {#if session.missing > 0 && !player.active && deviceVoice.possible && !deviceVoice.on && session.chosen.some(({ verse }) => verse.text.sanskrit)}
          <button type="button" class="quiet" onclick={() => offerVoice(() => session.start())}>Chant them on this device</button>
        {/if}
        {#if deviceVoice.trouble && player.skipped.length > 0}
          <p>{troubleText(deviceVoice.trouble)}</p>
        {/if}
        {#if player.skipped.length > 0}
          <p>Could not be loaded: {player.skipped.join(', ')}.</p>
        {/if}
      </div>
    </section>

    <section class="choices" aria-label="Choices">
      <Shelf folded open={choices.kind === 'whole' ? findText(choices.text) : undefined} href={({ id }) => `#/listen/text/${id}`} />
      <div>
        <label class="tick">
          <input type="checkbox" checked={choices.meanings} onchange={(event) => session.showMeanings(event.currentTarget.checked)} />
          Show meanings
        </label>
        {#if choices.meanings && verseShown}<Meanings verse={verseShown} />{/if}
      </div>
      <details>
        <summary>Choose what and how it plays</summary>
        <div class="more">
          <label class="field">
            <span>What to hear</span>
            <select value={choices.kind} onchange={(event) => session.choose(choices.from, choices.to, event.currentTarget.value as ChoiceKind)}>
              {#each kinds as kind (kind.value)}<option value={kind.value}>{kind.label}</option>{/each}
            </select>
          </label>
          {#if choices.kind === 'whole'}
            <label class="field">
              <span>Text</span>
              <select value={choices.text} onchange={(event) => session.chooseText(event.currentTarget.value)}>
                <TextOptions />
              </select>
            </label>
          {:else if choices.kind === 'one'}
            <label class="field">
              <span>Verse</span>
              <select value={choices.from} onchange={(event) => session.choose(event.currentTarget.value, event.currentTarget.value)}>
                {@render verses()}
              </select>
            </label>
          {:else if choices.kind === 'ten'}
            <label class="field">
              <span>Set</span>
              <select value={choices.from} onchange={(event) => session.choose(event.currentTarget.value, '')}>
                {#each sets as set (set.from)}<option value={set.from}>{set.label}</option>{/each}
              </select>
            </label>
          {:else if choices.kind === 'list'}
            {#if session.list}
              <label class="field">
                <span>List</span>
                <select value={choices.list} onchange={(event) => session.chooseList(event.currentTarget.value)}>
                  {#if choices.lists.length}
                    <optgroup label="Your lists">
                      {#each choices.lists as list (list.id)}<option value={list.id}>{list.name}</option>{/each}
                    </optgroup>
                  {/if}
                  {#if ready.length}
                    <optgroup label="Ready-made">
                      {#each ready as list (list.id)}<option value={list.id}>{t(list.name)}</option>{/each}
                    </optgroup>
                  {/if}
                </select>
              </label>
            {/if}
            {#if session.list?.how}{#key session.list.id}<ListEditor list={session.list} />{/key}{/if}
            <button type="button" class="outline" onclick={() => session.newList()}>Make a new list</button>
          {:else}
            <div class="pair">
              <label class="field">
                <span>From</span>
                <select value={choices.from} onchange={(event) => session.choose(event.currentTarget.value, choices.to)}>
                  {@render verses()}
                </select>
              </label>
              <label class="field">
                <span>To</span>
                <select value={choices.to} onchange={(event) => session.choose(choices.from, event.currentTarget.value)}>
                  {@render verses()}
                </select>
              </label>
            </div>
          {/if}
          {#if voices.list.length}
            <label class="field">
              <span>Voice</span>
              <select value={voices.chosen} onchange={(event) => session.chooseVoice(event.currentTarget.value)}>
                <option value="">Computer voice</option>
                {#each voices.list as voice (voice.id)}<option value={voice.id}>{voice.name}</option>{/each}
              </select>
            </label>
          {/if}
          <a class="voices" href="#/voice">{voices.list.length ? 'Your voices' : 'Use a voice you know'}</a>
          <h2>How it plays</h2>
          <Choice
            label="Speed"
            options={speeds.map((value) => ({ value: String(value), label: `${value}×` }))}
            bind:value={() => String(how.speed), (value) => session.adjust({ speed: Number(value) })}
          />
          <Choice
            label="Times to hear each verse"
            options={repeatCounts.map((value) => ({ value: String(value), label: String(value) }))}
            bind:value={() => String(how.repeats), (value) => session.adjust({ repeats: Number(value) })}
          />
          <EarTick pause={how.pause} onchange={(pause) => session.adjust({ pause })} />
          {#if how.pause !== 'ear'}
            <Choice
              label="Pause to repeat aloud"
              options={pauses}
              bind:value={() => how.pause, (pause) => session.adjust({ pause })}
            />
          {/if}
          <label class="tick">
            <input type="checkbox" checked={how.loop} onchange={(event) => session.adjust({ loop: event.currentTarget.checked })} />
            Start again after the last verse
          </label>
          <SpokenTick spoken={choices.spoken} onchange={(spoken) => session.speakMeanings(spoken)} />
          <div>
            <label class="tick">
              <input type="checkbox" checked={choices.drone} aria-describedby="drone-about" onchange={(event) => session.useDrone(event.currentTarget.checked)} />
              Soft drone under the chanting
            </label>
            <p class="about" id="drone-about">A steady sound like a tanpura, made on this device and tuned to the computer voice.</p>
          </div>
          <label class="field">
            <span>Sleep timer</span>
            <select value={session.sleep} onchange={(event) => session.setSleep(Number(event.currentTarget.value))}>
              {#each sleepTimes as time (time)}
                <option value={time}>{time ? `Stop after ${time} minutes` : 'Off'}</option>
              {/each}
            </select>
          </label>
        </div>
      </details>
    </section>
  </div>
{/if}

<style>
  .page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; margin-top: 1.25rem; }
  .stage { padding: 1.25rem; background: var(--raised); border: 1px solid var(--line); border-radius: var(--edge); }
  .where { max-width: none; display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; margin: 0; }
  .where > span { color: var(--muted); }
  .where .script { margin-left: auto; }
  .verse { --line-size: 1.35rem; margin: 0.75rem 0; }
  .verse div { margin: 0 -0.75rem; padding: 0.25rem 0.5rem 0.25rem 0.75rem; }
  /* A bar, because the shaded background already marks joined sounds. */
  .verse .now { background: var(--paper); box-shadow: inset 4px 0 var(--accent); }
  .turn { min-height: 1.55em; margin: 0 0 0.75rem; font-weight: 600; }
  .drive {
    display: grid;
    place-items: center;
    min-height: 3.25rem;
    margin-top: 0.75rem;
    border: 1px solid var(--accent);
    border-radius: 1.65rem;
    font-weight: 600;
    text-decoration: none;
  }
  .outline { min-height: 2.75rem; border: 1px solid var(--accent); border-radius: 1.4rem; background: none; color: var(--accent); font-weight: 600; cursor: pointer; }
  .quiet {
    display: block;
    width: 100%;
    min-height: 2.75rem;
    margin-top: 0.5rem;
    border: 0;
    background: none;
    color: var(--accent);
    cursor: pointer;
  }
  summary { min-height: 2.75rem; line-height: 2.75rem; color: var(--accent); font-weight: 600; cursor: pointer; }
  .more { display: grid; gap: 1.25rem; padding-top: 0.75rem; }
  h2 { margin-top: 0.5rem; }
  .notes { margin-top: 1rem; color: var(--muted); }
  /* The column may be narrower than the longest word beside a meaning. Safari would widen the page instead. */
  .choices { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; align-content: start; min-width: 0; }
  .voices { display: inline-flex; align-items: center; min-height: 2.75rem; }
  .field { display: grid; gap: 0.35rem; min-width: 0; }
  .field span { color: var(--muted); }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  select {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 0.6rem;
    border: 1px solid var(--line);
    border-radius: 0.5rem;
    background: var(--raised);
  }
  .about { margin: 0; color: var(--muted); }
  .tick { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; }
  .tick input { width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  @media (min-width: 52rem) {
    .page { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
    .stage { align-self: start; position: sticky; top: 1rem; }
  }
  /* On a tablet the buttons stay at the bottom edge, where the thumbs are, and the verse is larger. */
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) {
    .page { padding-bottom: 5.5rem; }
    .verse { --line-size: 1.6rem; }
    .choices :global(p) { font-size: 1.05rem; }
    .play { position: fixed; inset: auto 0 var(--menu-foot, 0px) var(--menu-side, 0px); z-index: 4; display: flex; justify-content: center; padding: 0.6rem 1rem; background: var(--raised); border-top: 1px solid var(--line); }
    .play :global(button) { min-width: 4.5rem; height: 3.75rem; border-radius: 1.9rem; }
    .play :global(.main) { min-width: 14rem; }
  }
  /* Nobody drives with a mouse. The page still opens by its address. */
  @media (min-width: 68rem) and (hover: hover) and (pointer: fine) {
    .drive { display: none; }
  }
  /* Half a verse on each row, which keeps Play in view in a low window. */
  @media (min-width: 68rem) {
    .page { grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); }
  }
</style>
