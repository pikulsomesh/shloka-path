<script lang="ts">
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import type { Syllable } from './syllables'

  interface Props {
    syllables: Syllable[]
    /** The syllable whose note is sounding, counted from 0. */
    now?: number
  }
  let { syllables, now }: Props = $props()
</script>

<ol lang={scripts[settings.script].lang}>
  {#each syllables as { roman, heavy }, i (i)}
    <li class={{ heavy, now: i === now }}>
      <span class="text">{show(roman, syllables[i - 1]?.roman)}</span>
      <span class="mark" aria-hidden="true"></span>
      <span class="hidden" lang="en">{heavy ? 'heavy' : 'light'}</span>
    </li>
  {/each}
</ol>

<style>
  ol { display: flex; flex-wrap: wrap; gap: 0.5rem 0.2rem; margin: 0.75rem 0; padding: 0; list-style: none; }
  li { position: relative; display: grid; justify-items: center; min-width: 1.4rem; padding: 0 0.15rem 0.3rem; border-radius: 0.4rem; }
  .heavy { min-width: 2.4rem; }
  .text { font: calc(1.2rem * var(--scale)) / 1.7 var(--script); }
  .mark { width: 0.45rem; height: 0.45rem; border-radius: 0.25rem; background: var(--muted); }
  .heavy .mark { width: 100%; background: var(--accent); }
  .now { background: var(--accent-wash); }
  .now .text { color: var(--accent); }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (forced-colors: active) {
    .mark { outline: 1px solid; }
    .now { outline: 2px solid; }
  }
</style>
