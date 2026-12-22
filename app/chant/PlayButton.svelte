<script lang="ts">
  import { t } from '../lib/labels'

  /** `label` is what it plays, such as "Verse 12". */
  let { label, playing, onclick }: { label: string; playing: boolean; onclick: () => void } = $props()
</script>

<button type="button" {onclick} aria-label={playing ? t`Pause ${label}` : t`Play ${label}`}>
  <span class={{ playing }} aria-hidden="true"></span>
</button>

<style>
  button { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; margin: -0.75rem 0; padding: 0; border: 0; background: none; color: var(--accent); cursor: pointer; }
  /* Drawn without an image, because the page for pasted verses allows none. */
  span { width: 0.9rem; height: 1rem; background: currentColor; clip-path: polygon(8% 0, 100% 50%, 8% 100%); }
  .playing { clip-path: polygon(0 0, 33% 0, 33% 100%, 67% 100%, 67% 0, 100% 0, 100% 100%, 0 100%); }
</style>
