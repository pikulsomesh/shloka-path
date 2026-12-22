<script lang="ts">
  import { songStarting, type Section, type Text } from '../lib/text'
  import { t } from '../lib/labels'

  /** Beside the text the list is always open, under a heading. */
  let { text, beside = false }: { text: Text; beside?: boolean } = $props()

  /** Long sections get a link at every tenth verse. */
  const jumps = ({ verses }: Section) => (verses.length > 20 ? verses.filter((_, i) => i % 10 === 0) : [])

  /** The first verses of its songs, where songs stand between other verses. */
  const songs = (section: Section) => section.verses.filter((verse) => songStarting(section, verse))

  function range({ verses }: Section): string {
    const numbers = verses.flatMap(({ number }) => number ?? [])
    const [first, last] = [numbers[0], numbers.at(-1)]
    if (first === undefined) return ''
    return first === last ? t`Verse ${first}` : t`Verses ${first} to ${last}`
  }
</script>

{#snippet list()}
  <ul>
    {#each text.sections as section (section.id)}
      <li>
        <a href="#/read/{section.verses[0]?.id}">{section.title}</a> <span>{range(section)}</span>
        {#if songs(section).length > 0}
          <ul class="jumps" aria-label="Songs in {section.title}">
            {#each songs(section) as verse (verse.id)}
              <li><a class="to-song" href="#/read/{verse.id}">Song {verse.song}</a></li>
            {/each}
          </ul>
        {:else if jumps(section).length > 0}
          <ul class="jumps" aria-label="Verses in {section.title}">
            {#each jumps(section) as verse (verse.id)}
              <li><a href="#/read/{verse.id}" aria-label="Go to verse {verse.number}">{verse.number}</a></li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ul>
  <p><a href="#/print/{text.id}">Print or save as PDF</a></p>
{/snippet}

{#if beside}
  <h2>Contents</h2>
  {@render list()}
{:else}
  <details>
    <summary>Contents</summary>
    {@render list()}
  </details>
{/if}

<style>
  details { max-width: 40rem; border-block: 1px solid var(--line); }
  summary { min-height: 2.75rem; line-height: 2.75rem; cursor: pointer; }
  h2 { margin: 0.75rem 0 0; font-size: 1.1rem; }
  ul { list-style: none; margin: 0 0 0.75rem; padding: 0; }
  a { display: inline-block; line-height: 2.75rem; }
  span { margin-left: 0.5rem; color: var(--muted); }
  .jumps { display: flex; flex-wrap: wrap; margin: 0; }
  .jumps a { min-width: 2.75rem; }
  .jumps .to-song { margin-right: 1rem; }
</style>
