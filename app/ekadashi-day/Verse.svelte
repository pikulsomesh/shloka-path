<script lang="ts">
  import type { Line } from '../../content/types'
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
  <h3>{title}</h3>
  {#each verse.lines as line, i (i)}
    <SanskritLine {line} view="easy" metre={verse.metre} end={i === verse.lines.length - 1 ? '॥' : '।'} />
  {/each}
  <p>{t(verse.meaning)}</p>
  <Sources {from} />
</div>

<style>
  h3 { font-size: 1.1rem; }
</style>
