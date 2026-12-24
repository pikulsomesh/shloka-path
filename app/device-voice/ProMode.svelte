<script lang="ts">
  import { settings } from '../lib/settings.svelte'
</script>

<h2>Pro mode</h2>
<label>
  <input
    type="checkbox"
    checked={settings.details === 'on'}
    aria-describedby="pro-about"
    onchange={(event) => (settings.details = event.currentTarget.checked ? 'on' : 'off')}
  />
  Show how each sound was made
</label>
<p id="pro-about">Shows which computer voice made each sound, and its details.</p>

<style>
  label { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; }
  input { width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  p { margin: 0; color: var(--muted); }
</style>
