<script lang="ts">
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import type { Change } from './examples'

  let { changes }: { changes: Change[] } = $props()
  const lang = $derived(scripts[settings.script].lang)
</script>

<ul>
  {#each changes as { parts, result, rule, where, href } (href)}
    <li>
      <a {href}>
        <span class="parts" {lang}>{parts.map((part) => show(part)).join(' + ')}</span>
        <span class="result" {lang}><span class="arrow" aria-hidden="true">→</span><span class="hidden">becomes</span> {show(result)}</span>
        <span class="rule">{rule ?? 'nothing changes'} · {where}</span>
      </a>
    </li>
  {/each}
</ul>

<style>
  ul { max-width: 40rem; margin: 0.75rem 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  a { display: grid; padding: 0.6rem 0; color: var(--ink); text-decoration: none; }
  .parts, .result { font: 1.2rem/1.6 var(--script); overflow-wrap: anywhere; }
  .parts { color: var(--muted); }
  .result { font-size: 1.35rem; }
  .arrow { font-family: var(--ui); color: var(--accent); }
  .rule { color: var(--muted); font-size: 0.9rem; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (hover: hover) {
    a:hover { background: var(--accent-wash); }
  }
</style>
