<script lang="ts">
  import { systems, type System } from '../lib/device'
  import { guideFor, systemNames, usualBrowser } from './guides'
  import { install } from './install.svelte'
  import { t } from '../lib/labels'

  let other = $state<System | ''>('')

  const guide = $derived(guideFor(other ? { system: other, browser: usualBrowser[other], insideApp: false } : install.device))
  const own = $derived(other === '')
</script>

<p>The app then has its own icon and opens without the browser’s bars. It is free, and there is no app store to go through.</p>

{#if own && install.installed}
  <p><strong>You are using the installed app.</strong></p>
{:else}
  <h3>{guide.title}</h3>
  {#if guide.note}<p>{t(guide.note)}</p>{/if}
  {#if own && install.canAsk}
    <p><button class="filled" type="button" onclick={() => install.ask()}>Install Shloka Path</button></p>
  {:else}
    <ol>{#each guide.steps as step (step)}<li>{t(step)}</li>{/each}</ol>
  {/if}
  <p>{t(guide.find)} Installing does not work from a private window.</p>
{/if}
<p>Open the app once while you are online. After that it also works without a connection.</p>

<label>
  Steps for another device
  <select bind:value={other}>
    <option value="">This device</option>
    {#each systems as system (system)}<option value={system}>{t(systemNames[system])}</option>{/each}
  </select>
</label>

<style>
  h3 { margin-top: 1.25rem; font-size: 1.15rem; }
  ol { max-width: 40rem; padding-left: 1.4rem; }
  li { margin: 0.35rem 0; }
  label { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.75rem; margin-top: 1rem; }
  select { min-height: 2.75rem; max-width: 100%; padding: 0 0.6rem; border: 1px solid var(--line); border-radius: 0.6rem; background: var(--raised); }
</style>
