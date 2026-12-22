<script lang="ts">
  import { welcome } from '../help/welcome.svelte'
  import { lastPlace } from '../reader/place'
  import { openedBooks } from './opened.svelte'

  // Decided once, from what is known at once, so that nothing below it moves while the page is open.
  const isNew = welcome.open || (openedBooks().length === 0 && !lastPlace())
</script>

{#if isNew}
  <section class="card" aria-labelledby="first-steps">
    <h2 id="first-steps">New here? Tap this first</h2>
    <p><a class="filled" href="#/read/vsn-names-1" onclick={() => welcome.close()}>Start with verse 1</a></p>
    <p>It opens the Viṣṇu Sahasranāma, one verse at a time, with its meaning. For another book, <a class="within" href="#/library">open the Library</a>.</p>
  </section>
{/if}
