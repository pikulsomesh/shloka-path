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
    <h2 id="listen-card"><a href="#/listen">Listen</a></h2>
    <p>
      {#if at}{at.verse.section}, {at.verse.label}{:else}{text.title}, from beginning to end{/if}
    </p>
    <button type="button" onclick={() => (player.active ? player.toggle() : session.playWhole(text.id))}>{label}</button>
  </section>
{/if}

<style>
  h2 { margin: 0; }
  a { display: inline-flex; align-items: center; min-width: 2.75rem; min-height: 2.75rem; color: inherit; }
  /* The card opens Listen. This button lies on top of it. */
  button {
    position: relative;
    min-width: 7rem;
    min-height: 2.75rem;
    padding: 0 1.25rem;
    border: 1px solid var(--accent);
    border-radius: 1.4rem;
    background: none;
    color: var(--accent);
    font-weight: 600;
    cursor: pointer;
  }
</style>
