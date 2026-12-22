<script lang="ts">
  import type { PauseMode } from './sound'

  let { pause, onchange }: { pause: PauseMode; onchange: (pause: PauseMode) => void } = $props()
  const id = $props.id()
</script>

<div>
  <label>
    <input
      type="checkbox"
      checked={pause === 'ear'}
      aria-describedby={id}
      onchange={(event) => onchange(event.currentTarget.checked ? 'ear' : 'none')}
    />
    Learn by ear
  </label>
  <p {id}>Hear a short piece and say it twice, then put the pieces together until you have the whole verse. You don’t need to look at the screen.</p>
</div>

<style>
  label { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; }
  input { width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  p { margin: 0; color: var(--muted); }
</style>
