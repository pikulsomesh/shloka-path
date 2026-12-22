<script lang="ts">
  import { finished } from './finished.svelte'
  import LessonPage from './LessonPage.svelte'
  import { lessonAt, lessons } from './lessons'

  /** Nothing for the list, or a lesson. */
  let { rest }: { rest: string[] } = $props()

  const lesson = $derived(lessonAt(rest[0]))
  const next = $derived(lessons.find(({ id }) => !finished.has(id)))
  const started = $derived(lessons.some(({ id }) => finished.has(id)))

  finished.refresh()

  // One lesson to the next is the same page to the app, so it does not move to the top by itself.
  let shown: string | undefined
  $effect(() => {
    const now = rest[0] ?? ''
    if (shown !== undefined && shown !== now) {
      window.scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    shown = now
  })
</script>

<svelte:window onstorage={() => finished.refresh()} />

{#if lesson}
  {#key lesson}<LessonPage {lesson} />{/key}
{:else}
  <h1>Sounds and rhythm</h1>
  <p>A short course for anyone new to Sanskrit. Every example is a word or a line of the Sahasranama.</p>
  <p>
    <a class="filled" href="#/sounds/{(next ?? lessons[0]!).id}">
      {next ? `${started ? 'Continue' : 'Start'}: ${next.title}` : 'Start again'}
    </a>
  </p>

  {#each new Set(lessons.map(({ group }) => group)) as group (group)}
    <h2 lang="en">{group}</h2>
    <ul>
      {#each lessons.filter((one) => one.group === group) as { id, title, about } (id)}
        <li>
          <a href="#/sounds/{id}">
            <span class="title" lang="en">{title}</span>
            <span class="quiet"><span lang="en">{about}</span>{#if finished.has(id)} · <span class="done">Done</span>{/if}</span>
          </a>
        </li>
      {/each}
    </ul>
  {/each}

  <p class="quiet">
    <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
    Claude wrote these lessons, and no Sanskrit teacher has checked them yet. Where your teacher or family says a sound differently, follow them.
  </p>
{/if}

<style>
  ul { max-width: 40rem; margin: 0.5rem 0 1.5rem; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  li a { display: grid; gap: 0.1rem; padding: 0.7rem 0; color: var(--ink); text-decoration: none; }
  .title { font-weight: 600; }
  .quiet { color: var(--muted); }
  li .quiet { font-size: 0.9rem; }
  .done { color: var(--accent); font-weight: 600; }
  .unreviewed { margin-right: 0.35rem; }
  @media (hover: hover) {
    li a:hover { background: var(--accent-wash); }
  }
</style>
