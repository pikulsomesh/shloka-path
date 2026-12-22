<script lang="ts">
  import type { Player } from './player.svelte'

  let { player, onstart, label = 'Play', disabled = false }: { player: Player; onstart: () => void; label?: string; disabled?: boolean } = $props()
</script>

<div class="controls">
  <button onclick={() => player.previous()} disabled={!player.active} aria-label="Previous verse">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2.5v14H6zM19 5v14L9.5 12z" /></svg>
  </button>
  <button class="main filled" onclick={() => (player.active ? player.toggle() : onstart())} {disabled}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {#if player.state === 'playing'}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M7 4.5v15L20 12z" />{/if}
    </svg>
    {player.state === 'playing' ? 'Pause' : player.state === 'paused' ? 'Resume' : label}
  </button>
  <button onclick={() => player.next()} disabled={!player.active} aria-label="Next verse">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 5H18v14h-2.5zM5 5v14l9.5-7z" /></svg>
  </button>
</div>

<style>
  .controls { display: flex; align-items: center; gap: 0.75rem; }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-width: 3.25rem;
    height: 3.25rem;
    cursor: pointer;
  }
  button:not(.filled) { border: 1px solid var(--line); border-radius: 1.65rem; background: none; }
  button:disabled { opacity: 0.4; cursor: default; }
  .main { flex: 0 1 auto; min-width: min(9rem, 100% - 8rem); }
  svg { width: 1.5rem; height: 1.5rem; fill: currentColor; }
</style>
