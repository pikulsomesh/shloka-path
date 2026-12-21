<script lang="ts">
  import DisplayOptions from '../lib/DisplayOptions.svelte'
  import { settingsPanels } from '../lib/plugins'
</script>

<h1>Settings</h1>
<DisplayOptions />
<p>These choices are kept on this device.</p>
{#each settingsPanels as { component: Panel }, i (i)}
  <Panel />
{/each}
