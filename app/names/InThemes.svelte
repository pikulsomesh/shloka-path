<script lang="ts">
  import type { Name } from '../../content/types'
  import { names, textIdOf } from '../lib/text'
  import { hasThemes, loadThemes, numbersIn, themesPage, type Theme } from './themes'

  /** In the word panel and on a name's page: where else this name leads. */
  let { name }: { name: Name } = $props()
  const textId = $derived(textIdOf(name))
  /** Only the names of Viṣṇu have a page for those that repeat. No name of Lalitā does. */
  const ours = $derived(names[name.n - 1] === name)
  const elsewhere = $derived(ours ? names.filter(({ n, roman }) => n !== name.n && roman === name.roman) : [])

  /** An extra, so a name without it is still complete. */
  async function themesOf(id: string, n: number): Promise<Theme[]> {
    if (!hasThemes(id)) return []
    const file = await loadThemes(id).catch(() => undefined)
    return file?.themes.filter((theme) => numbersIn(theme).includes(n)) ?? []
  }
</script>

{#if elsewhere.length > 0}
  <p>
    <a class="within" href="#/names/repeats/{name.n}">Also {elsewhere.length > 1 ? 'names' : 'name'} {elsewhere.map(({ n }) => n).join(', ')}</a>, and explained there again.
  </p>
{/if}
{#await themesOf(textId, name.n) then own}
  {#if own.length > 0}
    <p>
      {own.length > 1 ? 'Themes' : 'Theme'}:
      {#each own as theme (theme.id)}{" "}<a class="chip" href={themesPage(textId, theme.id)}>{theme.title}</a>{/each}
    </p>
  {/if}
{/await}

<style>
  p { margin: 0.35rem 0; }
  .within { line-height: 2.75rem; }
  .chip { margin: 0.2rem 0.15rem; }
</style>
