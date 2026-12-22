<script lang="ts">
  import { playerSession, texts } from './session.svelte'
  import { catalog } from './source'
  import { t } from '../lib/labels'

  /** For people who only want to hear the chanting: one button that plays the first text, from where they stopped. */
  const session = playerSession()
  const { player } = session
  const text = texts[0]
  const items = catalog.items.filter((item) => item.verse.text.id === text?.id && item.lines.length > 0)
  const place = $derived(items.findIndex((item) => item.verse.id === session.preferences.places[text?.id ?? '']))
  const at = $derived(player.active ? player.item : place > 0 ? items[place] : undefined)
  const label = $derived(player.state === 'playing' ? t('Pause') : player.state === 'paused' ? t('Resume') : place > 0 ? t('Continue') : t('Play'))
</script>

{#if text && items.length}
  <section class="card opens" aria-labelledby="listen-card">
    <button type="button" aria-label={label} title={label} onclick={() => (player.active ? player.toggle() : session.playWhole(text.id))}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={player.state === 'playing' ? 'M9 7.5v9M15 7.5v9' : 'M9.5 7v10l7.5-5z'} /></svg>
    </button>
    <a id="listen-card" href="#/listen"><strong>Listen</strong></a>
    <span>
      {#if at}{at.verse.section}, {at.verse.label}{:else}{text.title}, from beginning to end{/if}
    </span>
  </section>
{/if}

<style>
  /* app/pages/Ways.svelte lays the card out like its neighbours. The button stands where they have a drawing. */
  a { color: inherit; }
  /* The card opens Listen. This button lies on top of it, a little wider than a drawing but centred in the same place. */
  button {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    margin: 0 -0.375rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--action);
    color: var(--on-action);
    cursor: pointer;
  }
  /* The area around it can be tapped too. */
  button::before { content: ''; position: absolute; inset: -0.5rem; }
  svg { width: 1.5rem; fill: currentColor; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
  @media (forced-colors: active) { button { outline: 1px solid; } }
</style>
