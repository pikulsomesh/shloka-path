<script lang="ts">
  import { onMount } from 'svelte'
  import { releases } from '../../content/news.json'
  import { byDay, news } from '../help/news.svelte'
  import { writeTime } from '../lib/dates'
  import { catalog } from '../player/source'

  const days = byDay(releases)
  const written = (date: string) => writeTime(new Date(`${date}T12:00:00Z`), { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' })

  onMount(() => news.close())
</script>

<h1>What is new and next</h1>
<p>Tap a line to try it. New texts, meanings and stories are <a class="within" href="#/help/unreviewed">unreviewed</a> until a person has checked them.</p>

{#each days as { date, notes } (date)}
  <section aria-labelledby="new-{date}">
    <h2 id="new-{date}">{written(date)}</h2>
    <ul>
      {#each notes as { title, about, href } (title)}
        <li class="opens"><a {href}>{title}</a> <span>{about}</span></li>
      {/each}
    </ul>
  </section>
{/each}

<h2>Still to come</h2>
<ul>
  <li>{#if catalog.placeholder}The chanting, for every verse. Until then Listen plays soft tones.{:else}The chanting for the other texts.{/if}</li>
  <li>Checking how you say a verse, if it proves accurate enough.</li>
</ul>
<p class="build">This copy: <code data-testid="commit">{__COMMIT__}</code></p>

<style>
  h2 { margin: 1.75rem 0 0.25rem; font-size: 1.25rem; }
  ul { max-width: 40rem; margin: 0; padding: 0; list-style: none; }
  li { padding: 0.35rem 0 0.6rem; border-bottom: 1px solid var(--line); }
  li a { display: block; line-height: 2.25rem; font-weight: 600; }
  span { display: block; }
  span, .build { color: var(--muted); }
  .build { margin-top: 2rem; }
</style>
