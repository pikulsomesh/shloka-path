<script lang="ts">
  import DisplayOptions from '../lib/DisplayOptions.svelte'
  import { inOrder, orderOf, settingsPanels } from '../lib/plugins'

  /** Panels from here on grow after the page has opened, so nothing that can be tapped stands below them. */
  const GROWS = 90
  const panels = inOrder(settingsPanels)
  /** For somebody who has just arrived, above the choices. */
  const first = panels.filter((panel) => orderOf(panel) < 0)
  const steady = panels.filter((panel) => orderOf(panel) >= 0 && orderOf(panel) < GROWS)
  const growing = panels.filter((panel) => orderOf(panel) >= GROWS)
</script>

<h1>Settings</h1>
{#each first as { component: Panel }, i (i)}
  <Panel />
{/each}
<DisplayOptions />
<p>These choices are kept on this device, and on your other devices if you turn on sync.</p>
{#each steady as { component: Panel }, i (i)}
  <Panel />
{/each}

<h2>About</h2>
<ul>
  <li><a class="opens" href="#/help">Help</a></li>
  <li><a class="opens" href="#/credits">Credits</a></li>
  <li><a class="opens" href="#/status">What is new and next</a></li>
</ul>

{#each growing as { component: Panel }, i (i)}
  <Panel />
{/each}

<style>
  ul { max-width: 40rem; list-style: none; margin: 0.5rem 0; padding: 0; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  li a { display: block; font-weight: 600; line-height: 2.75rem; }
</style>
