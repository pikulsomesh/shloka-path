<script lang="ts">
  import DisplayOptions from '../lib/DisplayOptions.svelte'
  import type { SettingsPart } from '../lib/plugin'
  import { inOrder, settingsPanels } from '../lib/plugins'
  import { t } from '../lib/labels'

  /** Nothing for the choices about reading, or the part to show. "marks" is the first part, with its last choices open. */
  let { rest }: { rest: string[] } = $props()

  // labels
  const parts: { id: '' | SettingsPart; title: string }[] = [
    { id: '', title: 'Reading' },
    { id: 'sound', title: 'Sound and offline' },
    { id: 'device', title: 'City and device' },
    { id: 'data', title: 'Your data' },
  ]
  const part = $derived(parts.find(({ id }) => id === rest[0])?.id ?? '')
  const panels = $derived(inOrder(settingsPanels.filter((panel) => panel.part === part)))
</script>

<h1>Settings</h1>
<nav aria-label="Parts of Settings">
  {#each parts as { id, title } (id)}
    <a class="chip" href="#/settings{id && `/${id}`}" aria-current={part === id ? 'page' : undefined}>{t(title)}</a>
  {/each}
</nav>
{#if part === ''}
  <DisplayOptions view more={rest[0] === 'marks'} />
  <p class="quiet">These choices are kept on this device, and on your other devices if you sign in.</p>
{:else}
  <div class="panels">
    {#each panels as { component: Panel } (Panel)}<div><Panel /></div>{/each}
  </div>
{/if}

<style>
  nav { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1rem 0 1.5rem; }
  nav a[aria-current] { border-color: var(--accent); background: var(--accent-wash); }
  .panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr)); gap: 2rem 3rem; align-items: start; }
  .panels > div { min-width: 0; }
  .panels :global(h2) { margin-top: 0; }
  .quiet { color: var(--muted); }
</style>
