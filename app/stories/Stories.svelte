<script lang="ts">
  import Meaning from '../meanings/Meaning.svelte'
  import { storySource } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import { show } from '../lib/settings.svelte'
  import { names } from '../lib/text'
  import { loadStories, type StoryFile } from './stories'
  import { titleOf } from './title'

  /** Nothing for the list, or the id of a story. */
  let { rest }: { rest: string[] } = $props()

  let file = $state.raw<StoryFile | null>(null)
  let failed = $state(false)
  const at = $derived(file?.stories.findIndex(({ id }) => id === rest[0]) ?? -1)
  const story = $derived(file?.stories[at])
  const next = $derived(file?.stories[at + 1])

  loadStories().then((loaded) => (file = loaded), () => (failed = true))

  // One story to the next is the same page, so the app itself does not move to the top.
  let shown: string | undefined
  $effect(() => {
    const now = rest[0] ?? ''
    if (shown !== undefined && shown !== now) window.scrollTo(0, 0)
    shown = now
  })
</script>

{#snippet label()}
  {#if file?.review === 'unreviewed'}
    <p class="quiet"><a class="unreviewed" href="#/help/unreviewed">Unreviewed</a> Retold by Claude.</p>
  {/if}
{/snippet}

<p class="back">{#if rest[0]}<a href="#/stories">All stories</a>{:else}<a href="#/names">Names by theme</a>{/if}</p>
{#if failed}
  <h1>Stories behind the names</h1>
  <p>The stories could not be loaded. Check your connection, then open this page again.</p>
{:else if story}
  <article>
    <h1><Meaning source={storySource(story.id, 'title')} english={story.title} /></h1>
    {@render label()}
    {#each story.text as paragraph, i (i)}<p><Meaning source={storySource(story.id, i + 1)} english={paragraph} /></p>{/each}
    <TranslationNote of={story.text.map((paragraph, i) => [storySource(story.id, i + 1), paragraph])} />
    {#if story.note}<p class="note"><Meaning source={storySource(story.id, 'note')} english={story.note} /></p>{/if}
    <p class="quiet">
      Source: {story.source.work}. {story.source.place}.{#if story.source.translation}{' '}The English translation used: {story.source.translation}.{/if}
    </p>
    <h2>{story.names.length > 1 ? 'Names' : 'Name'} in the hymn</h2>
    <ul>
      {#each story.names as n (n)}
        <li><a href="#/name/{n}"><span class="sanskrit" lang="sa">{show(names[n - 1]!.roman)}</span> <span class="quiet">Name {n}</span></a></li>
      {/each}
    </ul>
  </article>
  {#if next}<p class="next"><a href="#/stories/{next.id}">Next story: {titleOf(next)}</a></p>{/if}
{:else}
  <h1>Stories behind the names</h1>
  {#if file && rest[0]}
    <p>There is no story at this address.</p>
  {:else if file}
    <p>{file.stories.length} stories about names in the Vishnu Sahasranama. Each one takes a minute or two and says which old book it follows.</p>
    {@render label()}
    <ul>
      {#each file.stories as { id, title, names: own } (id)}
        <li>
          <a href="#/stories/{id}"><strong><Meaning source={storySource(id, 'title')} english={title} /></strong> <span class="sanskrit" lang="sa">{show(names[own[0]! - 1]!.roman)}</span></a>
        </li>
      {/each}
    </ul>
  {/if}
{/if}

<style>
  .back { margin: 0; }
  .back a, .next a { display: inline-block; line-height: 2.75rem; }
  .quiet { color: var(--muted); }
  article { max-width: 40rem; }
  article > p { line-height: 1.65; }
  .note { padding-left: 1rem; border-left: 3px solid var(--line); }
  h2 { margin: 1.5rem 0 0; font: 600 1rem/1.5 var(--ui); }
  ul { list-style: none; margin: 0.5rem 0 1rem; padding: 0; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  li a { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.1rem 1rem; padding: 0.7rem 0; color: var(--ink); text-decoration: none; }
  strong { font: 700 1.1rem/1.5 var(--verse); }
  .sanskrit { font: calc(1.2rem * var(--scale))/1.5 var(--script); overflow-wrap: anywhere; }
  @media (hover: hover) {
    li a:hover { background: var(--accent-wash); }
  }
</style>
