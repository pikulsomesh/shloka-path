<script lang="ts">
  import { install } from '../help/install.svelte'
  import { kinds, type Kind } from '../lib/device'
  import { thisDevice } from '../lib/this-device.svelte'
  import { guides, mayForget } from './guides'
  import { t } from '../lib/labels'

  const { found } = thisDevice
  const kind = $derived(thisDevice.now.kind)
</script>

<section aria-labelledby="device-title">
  <h2 id="device-title">This device</h2>
  <label>
    Show help for
    <select bind:value={() => thisDevice.chosen, (chosen: Kind | 'auto') => thisDevice.choose(chosen)}>
      <option value="auto">Automatic: {found.kind === 'unknown' ? 'not recognised' : t(guides[found.kind].name)}</option>
      {#each kinds as each (each)}<option value={each}>{t(guides[each].name)}</option>{/each}
    </select>
  </label>
  <p>This decides which install steps and advice you see. It is kept on this device and sent nowhere.</p>
  {#if mayForget(kind, thisDevice.now.browser, install.installed)}
    <p><strong>Safari may delete your progress after seven days without a visit.</strong> To keep it, {#if kind === 'mac'}turn on sync or use Chrome.{:else}<a href="#/help/install">install the app</a> or turn on sync.{/if}</p>
  {/if}
  <p><a href="#/devices/{kind === 'unknown' ? '' : kind}">{kind === 'unknown' ? 'Using the app on each device' : `Using the app: ${t(guides[kind].name)}`}</a></p>
</section>

<style>
  label { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.75rem; margin-top: 0.75rem; }
  select { min-height: 2.75rem; max-width: 100%; padding: 0 0.6rem; border: 1px solid var(--line); border-radius: 0.6rem; background: var(--raised); }
  p a { display: inline-block; line-height: 2.75rem; }
  p strong ~ a { display: inline; line-height: inherit; }
</style>
