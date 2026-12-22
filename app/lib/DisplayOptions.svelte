<script lang="ts">
  import Choice from './Choice.svelte'
  import ScriptChoice from './ScriptChoice.svelte'
  import { displayPanels } from './plugins'
  import { settings } from './settings.svelte'
</script>

<div class="list">
  <Choice
    label="Verse size"
    bind:value={settings.size}
    options={[
      { value: 'small', label: 'Small' },
      { value: 'medium', label: 'Medium' },
      { value: 'large', label: 'Large' },
      { value: 'huge', label: 'Huge' },
    ]}
  />
  <ScriptChoice />
  {#if settings.script === 'roman'}
    <Choice
      label="Long e and o in Roman"
      bind:value={settings.longMarks}
      options={[{ value: 'plain', label: 'e and o' }, { value: 'marked', label: 'ē and ō' }]}
    />
  {/if}
  <Choice
    label="Reading marks (long vowels and joined sounds)"
    bind:value={settings.marks}
    options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]}
  />
  {#each displayPanels as { component: Panel }, i (i)}<Panel />{/each}
  <Choice
    label="Colours"
    bind:value={settings.theme}
    options={[
      { value: 'auto', label: 'Same as device' },
      { value: 'light', label: 'Day' },
      { value: 'dark', label: 'Night' },
    ]}
  />
</div>

<style>
  .list { display: grid; gap: 1.25rem; margin: 1rem 0; justify-items: start; }
</style>
