<script lang="ts">
  import { onMount } from 'svelte'
  import Features from './Features.svelte'
  import { install } from './install.svelte'
  import InstallSteps from './InstallSteps.svelte'
  import Keys from './Keys.svelte'
  import Letters from './Letters.svelte'
  import Marks from './Marks.svelte'
  import Scripts from './Scripts.svelte'

  /** Nothing, or the section to open at. */
  let { rest }: { rest: string[] } = $props()

  const sections = [
    { id: 'features', title: 'What you can do here' },
    { id: 'marks', title: 'Reading the marks' },
    { id: 'letters', title: 'Saying the letters' },
    { id: 'scripts', title: 'Reading in other scripts' },
    ...(['android', 'iphone'].includes(install.device.system) ? [] : [{ id: 'keys', title: 'Using the keyboard' }]),
    { id: 'install', title: 'Installing the app' },
    { id: 'sources', title: 'Where the words come from' },
  ]

  const show = (id: string | undefined) => document.getElementById(`help-${id}`)?.scrollIntoView()

  // After the app has moved to the top of the new page.
  onMount(() => {
    const wait = setTimeout(() => show(rest[0]))
    return () => clearTimeout(wait)
  })
</script>

<svelte:window onhashchange={() => show(rest[0])} />

<div class="prose">
<h1>Help</h1>
<nav aria-label="On this page">
  <ul>
    {#each sections as { id, title } (id)}
      <li><a class="opens" href="#/help/{id}" onclick={() => show(id)}>{title}</a></li>
    {/each}
  </ul>
</nav>

{#each sections as { id, title } (id)}
  <section id="help-{id}" aria-labelledby="help-{id}-title">
    <h2 id="help-{id}-title">{title}</h2>
    {#if id === 'features'}
      <Features />
    {:else if id === 'marks'}
      <Marks />
    {:else if id === 'letters'}
      <Letters />
    {:else if id === 'scripts'}
      <Scripts />
    {:else if id === 'keys'}
      <Keys />
    {:else if id === 'install'}
      <InstallSteps />
    {:else}
      <p>The texts come from open editions and libraries, named in <a class="within" href="#/credits">Credits</a>. The word breaks, meanings, stories and translations were prepared for this app from published sources. The chanting is by a computer voice.</p>
      <p>Where the sources read or divide a word differently, the word’s details say so. In other languages, tap a word to see the English beside its meaning.</p>
      <p>To suggest a correction, tap the word and choose “Report a mistake”. That opens a form on GitHub, which needs a free account.</p>
    {/if}
  </section>
{/each}
</div>

<style>
  nav ul { max-width: 40rem; margin: 0.5rem 0 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  nav li { border-bottom: 1px solid var(--line); }
  nav a { display: block; font-weight: 600; line-height: 2.75rem; }
  section { margin-top: 2rem; padding-top: 0.25rem; border-top: 1px solid var(--line); scroll-margin-top: 0.5rem; }
  h2 { margin-top: 1.25rem; }
</style>
