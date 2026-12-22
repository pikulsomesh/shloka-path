<script lang="ts">
  import { t } from './labels'
  import { shelves } from './shelves.svelte'
</script>

<!-- For inside a <select>. The value is the id of a text. -->
{#each shelves as { kind, title, texts } (kind)}
  <optgroup label={t(title)}>
    {#each texts as { id, title } (id)}<option value={id}>{title}</option>{/each}
  </optgroup>
{/each}
