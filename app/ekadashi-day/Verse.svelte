<script lang="ts">
  import type { Line } from '../../content/types'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import type { Source } from './customs'
  import Sources from './Sources.svelte'
  import { t } from '../lib/labels'

  interface Props {
    title: string
    verse: { metre: string; meaning: string; lines: Line[] }
    from: Source[]
  }
  let { title, verse, from }: Props = $props()
</script>

<div class="card">
  <div class="head"><h3>{title}</h3><ScriptButton /></div>
  {#each verse.lines as line, i (i)}
    <SanskritLine {line} view="easy" metre={verse.metre} end={i === verse.lines.length - 1 ? '॥' : '।'} />
  {/each}
  <p>{t(verse.meaning)}</p>
  <Sources {from} />
</div>

<style>
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  h3 { font-size: 1.1rem; }
</style>
