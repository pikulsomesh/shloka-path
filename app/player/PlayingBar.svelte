<script lang="ts">
  import { describeRange } from './catalog'
  import { sharedPlayer } from './player.svelte'

  /** Shows on other pages that sound is on, and lets the learner stop it. It takes up no space when nothing plays. */
  const player = sharedPlayer()
</script>

{#if player.active && player.item}
  <section aria-label="Playing">
    <a class="go" href={player.item.verse.page ?? '#/listen/now'}><span>{describeRange(player.item.verse, player.item.verse)}</span></a>
    <button type="button" onclick={() => player.toggle()}>{player.state === 'playing' ? 'Pause' : 'Resume'}</button>
  </section>
{/if}

<style>
  section {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.4rem 1.25rem calc(0.4rem + var(--under, 0px));
    background: var(--raised);
    border-top: 1px solid var(--line);
  }
  a { flex: 1; min-width: 0; }
  span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button {
    flex: none;
    min-width: 5.5rem;
    min-height: 2.75rem;
    border: 1px solid var(--line);
    border-radius: 1.4rem;
    background: none;
    cursor: pointer;
  }
</style>
