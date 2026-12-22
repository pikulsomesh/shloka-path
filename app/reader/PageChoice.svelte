<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import { settings } from '../lib/settings.svelte'
</script>

<!-- First in the "Aa" panel wherever a whole text is read. -->
<div>
  <Choice
    label="On each page"
    bind:value={settings.pages}
    options={[{ value: 'one', label: 'One verse' }, { value: 'fit', label: 'Full screen' }, { value: 'scroll', label: 'Scroll' }]}
  />
  {#if settings.pages !== 'scroll'}
    <Choice label="Meaning below the verse" bind:value={settings.withMeaning} options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} />
  {/if}
</div>

<style>
  div { display: grid; gap: 1.25rem; justify-items: start; margin: 1rem 0; }
</style>
