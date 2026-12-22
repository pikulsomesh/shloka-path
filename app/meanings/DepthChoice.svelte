<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import { settings } from '../lib/settings.svelte'
</script>

<Choice
  label="How much to explain"
  bind:value={settings.depth}
  options={[
    { value: 'short', label: 'Short' },
    { value: 'full', label: 'Full' },
    { value: 'simple', label: 'Simple' },
  ]}
/>
