<script lang="ts">
  import { t } from './labels'
  import { languageName } from './text-language'
  import { shelves } from './shelves.svelte'
</script>

<!-- For inside a <select>. The value is the id of a text. -->
{#each shelves as { kind, title, texts } (kind)}
  <optgroup label={t(title)}>
    {#each texts as { id, title, language } (id)}{const name = $derived(languageName(language))}<option value={id}>{name ? `${title} (${name})` : title}</option>{/each}
  </optgroup>
{/each}
