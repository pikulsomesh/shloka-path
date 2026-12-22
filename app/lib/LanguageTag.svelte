<script lang="ts">
  import type { TextLanguage } from '../../content/types'
  import { languageName } from './text-language'

  let { language }: { language: TextLanguage } = $props()
  const name = $derived(languageName(language))
</script>

<!-- Most texts are in Sanskrit, so only another language is named. -->
{#if name}<span>{name}</span>{/if}

<style>
  span {
    display: inline-block;
    padding: 0 0.5rem;
    border: 1px solid var(--line);
    border-radius: 1rem;
    background: var(--raised);
    color: var(--ink);
    font: 600 0.85rem/1.6 var(--ui);
    white-space: nowrap;
  }
</style>
