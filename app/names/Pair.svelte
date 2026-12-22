<script lang="ts">
  import type { Explained } from './commentaries'

  let { explained }: { explained: Explained } = $props()
</script>

<dl>
  <div><dt>Śaṅkara</dt><dd lang="en">{explained.shankara}</dd></div>
  <div><dt>The Vyākhyā</dt><dd lang="en">{explained.vyakhya}</dd></div>
</dl>

<style>
  dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 0.6rem; margin: 0.5rem 0; }
  div { padding: 0.6rem 0.9rem; border-left: 3px solid var(--line); }
  dt { color: var(--muted); font-size: 0.9rem; }
  dd { margin: 0; }
</style>
