<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { settings } from './settings.svelte'
  import { t } from './labels'

  const deviceIsDark = new MediaQuery('(prefers-color-scheme: dark)')
  const dark = $derived(settings.theme === 'auto' ? deviceIsDark.current : settings.theme === 'dark')
  const word = $derived(dark ? t('Light') : t('Dark'))
</script>

<button type="button" class="theme" aria-label="{word} colours" title="{word} colours" onclick={() => (settings.theme = dark ? 'light' : 'dark')}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {#if dark}
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    {:else}
      <!-- Solid, because the menu has the outline of a moon for Ekadashi. -->
      <path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    {/if}
  </svg>
  <span>{word}</span>
</button>

<style>
  button {
    order: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-width: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--muted);
    line-height: 2.75rem;
    cursor: pointer;
  }
  svg { width: 1.25rem; height: 1.25rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  /* The header has room for the word only on a wide screen. */
  @media (max-width: 63.99rem) {
    /* The area to tap is wider than the picture, so it reaches into the gaps beside it. */
    button { margin: 0 -0.75rem; }
    span { display: none; }
  }
</style>
