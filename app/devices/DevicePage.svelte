<script lang="ts">
  import { install } from '../help/install.svelte'
  import { kinds } from '../lib/device'
  import { guides } from './guides'
  import { t } from '../lib/labels'

  /** Nothing for the list of all devices, or one kind. */
  let { rest }: { rest: string[] } = $props()

  const kind = $derived(kinds.find((each) => each === rest[0]))
  const own = $derived(kind !== undefined && kind === install.device.kind)
</script>

{#if kind}
  <h1>{guides[kind].title}</h1>
  {#if own && !install.installed}
    <p><a class="filled" href="#/help/install">Install the app</a></p>
  {/if}
  {#each guides[kind].parts as { title, points } (title)}
    <h2>{title}</h2>
    <ul>{#each points as point (point)}<li>{t(point)}</li>{/each}</ul>
  {/each}
  <p class="tried">This was tried with a browser that imitates the device, not yet on a real one.</p>
  <h2>Other devices</h2>
{:else}
  <h1>Using the app on each device</h1>
  <p>It is the same app everywhere, at the same address. It fits its layout to the window.</p>
{/if}
<ul class="devices">
  {#each kinds.filter((each) => each !== kind) as each (each)}
    <li><a class="opens" href="#/devices/{each}">{t(guides[each].name)}</a></li>
  {/each}
</ul>

<style>
  ul { max-width: 40rem; margin: 0.5rem 0; padding-left: 1.25rem; }
  li { margin: 0.4rem 0; }
  .devices { padding: 0; list-style: none; border-top: 1px solid var(--line); }
  .devices li { margin: 0; border-bottom: 1px solid var(--line); }
  .devices a { display: block; font-weight: 600; line-height: 2.75rem; }
  .tried { margin-top: 1.5rem; color: var(--muted); }
</style>
