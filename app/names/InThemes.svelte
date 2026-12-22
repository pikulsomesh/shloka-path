<script lang="ts">
  import type { Name } from '../../content/types'
  import { names } from '../lib/text'
  import { loadThemes, numbersIn } from './themes'

  /** In the word panel and on a name's page: where else this name leads. */
  let { name }: { name: Name } = $props()
  const elsewhere = $derived(names.filter(({ n, roman }) => n !== name.n && roman === name.roman))
</script>

{#if elsewhere.length > 0}
  <p>
    <a href="#/names/repeats/{name.n}">Also {elsewhere.length > 1 ? 'names' : 'name'} {elsewhere.map(({ n }) => n).join(', ')}</a>, and explained there again.
  </p>
{/if}
{#await loadThemes() then { themes }}
  {@const own = themes.filter((theme) => numbersIn(theme).includes(name.n))}
  {#if own.length > 0}
    <p>
      {own.length > 1 ? 'Themes' : 'Theme'}:
      {#each own as theme, i (theme.id)}{i > 0 ? ', ' : ''}<a href="#/names/{theme.id}">{theme.title}</a>{/each}
    </p>
  {/if}
{:catch}<!-- An extra, so a name without it is still complete. -->{/await}

<style>
  p { margin: 0.35rem 0; }
  a { display: inline-block; line-height: 2.75rem; }
</style>
