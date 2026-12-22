<script lang="ts">
  import { t } from '../lib/labels'

  /** `label` is what it plays, such as "Verse 12". */
  let { label, playing, onclick }: { label: string; playing: boolean; onclick: () => void } = $props()
</script>

<button type="button" {onclick} aria-label={playing ? t`Pause ${label}` : t`Play ${label}`}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {#if playing}<path d="M6 5h4v14H6zM14 5h4v14h-4z" />{:else}<path d="M7 4.5v15L20 12z" />{/if}
  </svg>
</button>

<style>
  button { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; margin: -0.75rem 0; padding: 0; border: 0; background: none; color: var(--accent); cursor: pointer; }
  svg { width: 1.35rem; height: 1.35rem; fill: currentColor; }
</style>
