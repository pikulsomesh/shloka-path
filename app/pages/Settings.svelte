<script lang="ts">
  import DisplayOptions from '../lib/DisplayOptions.svelte'
  import { inOrder, settingsPanels } from '../lib/plugins'
</script>

<h1>Settings</h1>
<DisplayOptions />
<p>These choices are kept on this device, and on your other devices if you turn on sync.</p>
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
  ul { list-style: none; margin: 0.5rem 0; padding: 0; }
  li a { line-height: 2.75rem; }
</style>
