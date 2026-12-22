<script lang="ts">
  import type { Name } from '../../content/types'
  import { names } from '../lib/text'
  import { loadCommentaries, type CommentariesFile } from './commentaries'
  import Pair from './Pair.svelte'

  /** In the word panel and on a name's page, for a name that two commentaries explain differently. */
  let { name }: { name: Name } = $props()

  let file = $state.raw<CommentariesFile | null>(null)
  const explained = $derived(names[name.n - 1] === name ? file?.names.find(({ n }) => n === name.n) : undefined)
  loadCommentaries().then((loaded) => (file = loaded), () => {}) // An extra, so a name without it is still complete.
</script>

{#if explained}
  <h3>Explained in two ways</h3>
  <Pair {explained} />
  <p class="source">
    Put in short by Claude from the two commentaries in Sastry’s book of 1927{#if file?.review === 'unreviewed'}. <a class="within" href="#/help/unreviewed">Unreviewed</a>{/if}.
    <a class="go" href="#/names/commentaries">More names like this</a>
  </p>
{/if}

<style>
  h3 { margin: 1rem 0 0; font: 600 1rem/1.5 var(--ui); }
</style>
