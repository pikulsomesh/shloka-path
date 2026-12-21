<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import { inOrder, settingsPanels } from '../lib/plugins'
  import { settings } from '../lib/settings.svelte'
</script>

<h1>Settings</h1>
<div class="list">
  <Choice
    label="Script"
    bind:value={settings.script}
    options={[{ value: 'roman', label: 'Roman' }, { value: 'devanagari', label: 'Devanagari' }]}
  />
  <Choice
    label="Long e and o in Roman"
    bind:value={settings.longMarks}
    options={[{ value: 'plain', label: 'e and o' }, { value: 'marked', label: 'ē and ō' }]}
  />
  <Choice
    label="Reading marks (long vowels and joined sounds)"
    bind:value={settings.marks}
    options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]}
  />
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
<p>These choices are kept on this device.</p>
{#each inOrder(settingsPanels) as { component: Panel }, i (i)}
  <Panel />
{/each}

<h2>About</h2>
<ul>
  <li><a href="#/help">Help</a></li>
  <li><a href="#/credits">Credits</a></li>
  <li><a href="#/status">What is new and next</a></li>
</ul>

<style>
  .list { display: grid; gap: 1.5rem; margin: 1.5rem 0; justify-items: start; }
  ul { list-style: none; margin: 0.5rem 0; padding: 0; }
  li a { line-height: 2.75rem; }
</style>
