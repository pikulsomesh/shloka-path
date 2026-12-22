<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import { settings } from '../lib/settings.svelte'
</script>

<!-- First behind the gear wherever a whole text is read. -->
<Choice
  label="On each page"
  bind:value={settings.pages}
  options={[{ value: 'one', label: 'One verse' }, { value: 'fit', label: 'Full screen' }, { value: 'scroll', label: 'Scroll' }]}
/>
{#if settings.pages !== 'scroll'}
  <Choice label="Meaning" bind:value={settings.withMeaning} options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} />
{/if}
