<script lang="ts">
  import Sources from '../ekadashi-day/Sources.svelte'
  import { books } from '../books/list'
  import { texts } from '../lib/text'
  import { hasAbout, loadAbout, type Part } from './about'

  /** The id of a text or of a long book. */
  let { rest }: { rest: string[] } = $props()

  const text = $derived.by(() => {
    const id = rest[0]
    if (!id || !hasAbout(id)) return undefined
    const book = books.find((own) => own.id === id && !own.division)
    if (book) return { id, title: book.title, href: book.href }
    const short = texts.find((own) => own.id === id)
    return short && { id, title: short.title, href: `#/read/${short.verses[0]!.id}` }
  })
</script>

{#snippet list(parts: Part[])}
  {#each parts as { title, claims } (title)}
    <h3 lang="en">{title}</h3>
    <ul>
      {#each claims as claim (claim.text)}<li><span lang="en">{claim.text}</span><Sources from={claim.from} /></li>{/each}
    </ul>
  {/each}
{/snippet}

<h1>The story behind this text</h1>

{#if text}
  <p class="title">{text.title}</p>
  {#await loadAbout(text.id) then about}
    {#if about}
      {#if about.review === 'unreviewed'}
        <p class="quiet">
          <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
          Claude wrote this page from the sources named. No person has checked it yet.
        </p>
      {/if}
      <h2>What the text says</h2>
      {@render list(about.text)}
      <h2>What came later</h2>
      {@render list(about.later)}
      <p><a class="filled" href={text.href}>Read the text</a></p>
    {/if}
  {:catch}
    <p>This page could not be loaded. Connect to the internet and open it again.</p>
  {/await}
{:else}
  <p>There is no story here yet. <a class="go" href="#/read">Go to Read</a></p>
{/if}

<style>
  .title { font-size: 1.2rem; }
  .quiet { color: var(--muted); }
  h3 { margin-top: 1.25rem; font-size: 1.1rem; }
  ul { max-width: 40rem; margin: 0.5rem 0; padding-left: 1.25rem; }
  li { margin-bottom: 0.9rem; }
</style>
