<script lang="ts">
  import type { Name } from '../../content/types'
  import { pluginPages } from '../lib/plugins'
  import { show } from '../lib/settings.svelte'
  import { pageOfName, textIdOf } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource } from '../meanings/sources'
  import { t } from '../lib/labels'

  let { name, note }: { name: Name; note?: string } = $props()

  const verse = $derived(`#/read/${textIdOf(name)}-names-${name.verse}/${name.n}`)
  /** The name's own page, or its place in the verse in an app without that page. */
  const page = $derived(pluginPages.some(({ route }) => route === 'name') ? pageOfName(name) : verse)
</script>

<li>
  <a class="name" href={page}>
    <span class="sanskrit" lang="sa">{show(name.roman)}</span>
    <span><Meaning source={nameSource(name)} english={name.meaning} /></span>
    {#if note}<span class="quiet">{t(note)}</span>{/if}
  </a>
  <a class="verse" href={verse} aria-label="Name {name.n}, in verse {name.verse}">Verse {name.verse}</a>
</li>

<style>
  li { display: flex; align-items: start; gap: 1rem; border-bottom: 1px solid var(--line); }
  .name { flex: 1; min-width: 0; display: grid; gap: 0.1rem; padding: 0.7rem 0; color: var(--ink); text-decoration: none; }
  .sanskrit { font: calc(1.35rem * var(--scale))/1.5 var(--script); overflow-wrap: anywhere; }
  .quiet { color: var(--muted); }
  .verse { flex: none; padding: 0.4rem 0; font-size: 0.9rem; line-height: 2.75rem; white-space: nowrap; }
  @media (hover: hover) {
    .name:hover { background: var(--accent-wash); }
  }
</style>
