<script lang="ts">
  import { show } from '../lib/settings.svelte'
  import { names } from '../lib/text'
  import { loadCommentaries, type CommentariesFile } from './commentaries'
  import Pair from './Pair.svelte'

  let file = $state.raw<CommentariesFile | null>(null)
  let failed = $state(false)
  loadCommentaries().then((loaded) => (file = loaded), () => (failed = true))
</script>

{#if failed}
  <p>The comparisons could not be loaded. Check your connection, then open this page again.</p>
{:else if file}
  <p>These {file.names.length} names are explained in clearly different ways by two commentaries.</p>
  {#if file.review === 'unreviewed'}
    <p class="quiet">
      <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
      Put in short by Claude. Open a name to read what the book itself says.
    </p>
  {/if}
  <details>
    <summary>Where these come from</summary>
    <p>Both commentaries are in R. A. Sastry’s English book of 1927. The first is Śaṅkara’s, the main commentary of the Advaita tradition.</p>
    <p>The second is a Vyākhyā, which means “explanation”. Sastry says that it quotes mostly from Parāśara Bhaṭṭar, a teacher of the Śrī Vaiṣṇava tradition. It also honours Śaṅkara, so do not take it as the Śrī Vaiṣṇava view itself.</p>
    <p>Bhaṭṭar’s own commentary and the Dvaita explanations are not here. We found no text of them that this app may use and whose source we could confirm.</p>
  </details>
  <ul>
    {#each file.names as explained (explained.n)}
      <li>
        <h2><a class="sanskrit" lang="sa" href="#/name/{explained.n}">{show(names[explained.n - 1]!.roman)}</a> <span class="quiet">Name {explained.n}</span></h2>
        <Pair {explained} />
      </li>
    {/each}
  </ul>
{/if}

<style>
  .quiet { color: var(--muted); }
  summary { line-height: 2.75rem; cursor: pointer; }
  ul { list-style: none; margin: 1rem 0; padding: 0; border-top: 1px solid var(--line); }
  li { padding: 0.6rem 0; border-bottom: 1px solid var(--line); }
  h2 { margin: 0; font-size: 1rem; }
  h2 .quiet { font: 400 0.9rem var(--ui); }
  .sanskrit { display: inline-block; margin-right: 0.6rem; font: calc(1.35rem * var(--scale))/2 var(--script); overflow-wrap: anywhere; }
</style>
