<script lang="ts">
  import type { Name } from '../../content/types'
  import { show } from '../lib/settings.svelte'
  import { commentaryOn } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource } from '../meanings/sources'

  /** The places where one name is printed. */
  let { same }: { same: Name[] } = $props()
  let open = $state(false)

  /** A longer commentary stays closed at first, so that the meanings can be compared at a glance. */
  const LONG = 350
</script>

<details id="same-{same[0]!.n}" bind:open>
  <summary>
    <span class="sanskrit" lang="sa">{show(same[0]!.roman)}</span>
    <span class="quiet">{same.length} times</span>
  </summary>
  <!-- There are many of these on the page, so each is drawn only when it is opened. -->
  {#if open}
    <ol>
      {#each same as name (name.n)}
        <li>
          <h3>Name {name.n} <a class="go" href="#/read/vsn-names-{name.verse}/{name.n}">Verse {name.verse}</a></h3>
          <p><Meaning source={nameSource(name)} english={name.meaning} /></p>
          {#await commentaryOn(name) then { commentary }}
            {#if commentary}
              {#if name.other}
                <p class="quiet">The source has <span class="sanskrit small" lang="sa">{show(name.other.roman)}</span> here, and the commentary may explain that word.</p>
              {/if}
              {#if commentary.length > LONG}
                <details class="long">
                  <summary>Śaṅkara’s commentary</summary>
                  <blockquote lang="en">{commentary}</blockquote>
                </details>
              {:else}
                <blockquote lang="en">{commentary}</blockquote>
              {/if}
            {:else}
              <p class="quiet">The source gives no commentary for this one.</p>
            {/if}
          {:catch}
            <p>The commentary could not be loaded. Check your connection, then open the name again.</p>
          {/await}
        </li>
      {/each}
    </ol>
  {/if}
</details>

<style>
  details:not(.long) { border-bottom: 1px solid var(--line); }
  summary { padding: 0.5rem 0; cursor: pointer; }
  .long summary { padding: 0; line-height: 2.75rem; color: var(--accent); }
  .sanskrit { font: calc(1.35rem * var(--scale))/1.5 var(--script); overflow-wrap: anywhere; }
  .small { font-size: 1.1em; }
  summary .quiet { margin-left: 0.5rem; }
  .quiet { color: var(--muted); }
  ol { list-style: none; margin: 0 0 1rem; padding: 0; }
  li { margin: 0.5rem 0 1rem; padding-left: 1rem; border-left: 3px solid var(--line); }
  h3 { font: 600 1rem/2.75rem var(--ui); }
  h3 a { margin-left: 0.75rem; font-weight: 400; }
  p { margin: 0 0 0.35rem; }
  blockquote { max-width: 40rem; margin: 0; overflow-wrap: anywhere; }
</style>
