<script lang="ts">
  import type { Name } from '../../content/types'
  import { loadStories, type Story } from './stories'
  import { titleOf } from './title'

  /** In the word panel and on a name's page: the stories told about this name. */
  let { name }: { name: Name } = $props()

  let stories = $state.raw<Story[]>([])
  const own = $derived(stories.filter(({ names }) => names.includes(name.n)))
  loadStories().then((file) => (stories = file.stories), () => {}) // An extra, so a name without it is still complete.
</script>

{#each own as story (story.id)}
  <p>Story: <a href="#/stories/{story.id}">{titleOf(story)}</a></p>
{/each}

<style>
  p { margin: 0.35rem 0; }
  a { display: inline-block; line-height: 2.75rem; }
</style>
