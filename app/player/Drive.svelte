<script lang="ts">
  import { playerKeys } from './keys'
  import { playerSession } from './session.svelte'
  import { catalog } from './source'
  import { t } from '../lib/labels'

  // Every page is given what follows its address. This one has no use for it.
  let _: { rest: string[] } = $props()

  // labels
  const rests = {
    none: 'no pause', half: 'a pause after each line', shloka: 'a pause after each verse',
  }

  const session = playerSession()
  const { player } = session

  const choices = $derived(session.how)
  const from = $derived(session.place > 0 ? session.playable[session.place]?.verse : undefined)
  const how = $derived(
    [
      t`${choices.speed}× speed`,
      choices.repeats === 1 ? t('each once') : t`each ${choices.repeats} times`,
      choices.pause === 'ear'
        ? t('learning by ear')
        : t(rests[choices.pause]),
      choices.loop ? t('starting again at the end') : '',
      session.preferences.spoken ? t('with the meaning read after each verse') : '',
      session.preferences.drone ? t('with a soft drone') : '',
    ].filter(Boolean).join(', '),
  )
</script>

<svelte:window onkeydown={(event) => playerKeys(event, player, () => session.start())} />

{#if player.active}
  <div class="road">
    <button class="whole" onclick={() => player.toggle()}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {#if player.state === 'playing'}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M7 4.5v15L20 12z" />{/if}
      </svg>
      <span>{player.state === 'playing' ? 'Pause' : 'Resume'}</span>
      <small data-testid="place">{player.index + 1} of {player.items.length}</small>
    </button>
    <button class="end" onclick={() => player.stop()}>End</button>
  </div>
{:else}
  <h1>Drive mode</h1>
  {#if session.playable.length === 0}
    <p>The chosen verses have no sound yet.</p>
  {:else}
    <p class="what">{session.title}{from ? (from.number ? `, continuing from verse ${from.number}` : `, continuing from ${from.label}`) : ''}</p>
    <p class="how">{how[0]!.toUpperCase() + how.slice(1)}.</p>
    <button class="start filled" onclick={() => session.start()}>Start</button>
    <p role="status">
      {#if player.state === 'finished'}Finished.{:else if player.state === 'asleep'}Stopped by the sleep timer.{:else if player.state === 'failed'}The sound could not be loaded. Check your
        connection, then press Start.{/if}
    </p>
    <p>Press Start before you set off. Everything after that is sound only, so you can lock the phone and leave it alone.</p>
    {#if catalog.placeholder}
      <p>The chanting has not been made yet. You will hear soft test tones, one for each syllable.</p>
    {:else if session.playable.some((item) => !item.voice && item.verse.audioReview !== 'approved')}
      <p>Some of this chanting is unreviewed. A computer voice made it, and no person has checked it yet.</p>
    {/if}
  {/if}
  <p><a class="go" href="#/listen/now">Change what plays</a></p>
{/if}

<style>
  .what { font: 1.35rem/1.4 var(--verse); margin-top: 1rem; }
  .how { color: var(--muted); }
  .start {
    display: block;
    width: 100%;
    height: min(45vh, 20rem);
    margin: 1.25rem 0;
    border-radius: 1.25rem;
    font: 700 3.5rem/1 var(--verse);
    cursor: pointer;
  }
  /* Dark whatever the theme, so that the phone does not light up the car at night. The colours are fixed because the
     build settles the theme's variables for the whole page, so they cannot be dark in one place. */
  .road { position: fixed; inset: 0; z-index: 10; background: #0d0906; color: #cbae9d; color-scheme: dark; }
  .whole {
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 1rem;
    width: 100%;
    height: 100%;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .whole:focus-visible { outline-offset: -6px; }
  .whole svg { width: 9rem; height: 9rem; fill: currentColor; }
  .whole span { font: 700 2.5rem/1 var(--verse); }
  .whole small { font-size: 1.1rem; }
  .end {
    position: absolute;
    top: max(1rem, env(safe-area-inset-top));
    right: max(1rem, env(safe-area-inset-right));
    min-width: 5rem;
    height: 3.25rem;
    border: 1px solid #463127;
    border-radius: 0.5rem;
    background: #0d0906;
    cursor: pointer;
  }
</style>
