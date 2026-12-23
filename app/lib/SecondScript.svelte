<script lang="ts">
  import { t } from './labels'
  import { scripts, type Script } from './scripts'
  import { settings } from './settings.svelte'

  const id = $props.id()
  const names = Object.entries(scripts) as [Script, (typeof scripts)[Script]][]
</script>

<div>
  <label for={id}>Second script, under each line</label>
  <select {id} bind:value={settings.second}>
    <option value="none">None</option>
    {#each names as [script, { name, own }] (script)}
      <option value={script} disabled={script === settings.script}>{own ? `${own} · ${t(name)}` : t(name)}</option>
    {/each}
  </select>
</div>

<style>
  label { display: block; margin-bottom: 0.4rem; }
</style>
