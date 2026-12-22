<script lang="ts">
  import { t } from '../lib/labels'
  import { names } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource } from '../meanings/sources'
  import { scripts, toScript } from '../lib/scripts'
  import { settings, showIn } from '../lib/settings.svelte'
  import { progress } from '../progress/progress.svelte'
  import { lessons, type Lesson } from './lessons'
  import { kindOf, romanOf, wordsFor } from './letters'
  import { lessonRound } from './questions'
  import Round from './Round.svelte'
  import { noteOn, type Course } from './scripts'

  let { course, lesson }: { course: Course; lesson: Lesson } = $props()

  const number = $derived(lessons.indexOf(lesson) + 1)
  const next = $derived(lessons[number])
  const lang = $derived(scripts[course].lang)
</script>

<p class="back"><a href="#/learn-script/{course}">All lessons</a></p>
<h1>Lesson {number}</h1>
<p class="quiet">{t(scripts[course].name)} <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a></p>
<p>{lesson.about}</p>

<h2>New letters</h2>
<ul class="letters">
  {#each lesson.letters as letter (letter)}
    <li>
      <span class="shape" data-script={course} {lang}>{toScript(romanOf(letter), course)}</span>
      <span>
        <b lang="sa-Latn">{showIn('roman', romanOf(letter))}</b>
        {#if kindOf(letter) === 'sign'}<span class="note">The sign for {showIn('roman', letter.replace('+', ''))}, here on na</span>{/if}
        <span class="note">{t(noteOn(course, letter) ?? '')}</span>
      </span>
    </li>
  {/each}
</ul>

<h2>Read these names</h2>
<p>Read each one aloud, then tap it to check.</p>
<ul class="words">
  {#each wordsFor(lesson) as { n, verse, roman, meaning } (n)}
    <li>
      <details>
        <summary data-script={course} {lang}>{toScript(roman, course)}</summary>
        <p><b lang="sa-Latn">{showIn('roman', roman)}</b> <Meaning source={nameSource(names[n - 1]!)} english={meaning} /> <a class="go" href="#/read/vsn-names-{verse}/{n}">Name {n}</a></p>
      </details>
    </li>
  {/each}
</ul>

<h2>Try it</h2>
<Round {course} make={() => lessonRound(lesson, course)} save={(right, missed) => progress.record({ kind: 'letters', script: course, lesson: lesson.id, right, missed })}>
  {#if next}
    <a class="filled" href="#/learn-script/{course}/{next.id}">Next: Lesson {number + 1}</a>
  {:else}
    <p>That was the last lesson. Less common joined letters are left, and most of them show their parts.</p>
    <a class="filled" href="#/read/text/vsn" onclick={() => (settings.script = course)}>Read the verses in {t(scripts[course].name)}</a>
  {/if}
</Round>

<style>
  .back { margin: 0 0 0.25rem; }
  .quiet, .note { color: var(--muted); }
  .quiet { margin-top: 0.25rem; }
  .unreviewed { margin-left: 0.5rem; }
  ul { max-width: 40rem; margin: 0.75rem 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  .letters li { display: grid; grid-template-columns: minmax(5rem, auto) 1fr; align-items: center; gap: 1rem; padding: 0.5rem 0; }
  .shape { font: 2.4rem/1.5 var(--script); }
  .letters b { font: 700 1.35rem var(--verse); color: var(--accent); }
  .note { display: block; font-size: 0.9rem; }
  summary { padding: 0.45rem 0; font: 1.6rem/1.6 var(--script); cursor: pointer; overflow-wrap: anywhere; }
  details p { margin: 0 0 0.75rem; }
  details b { font: 700 1.2rem var(--verse); margin-right: 0.35rem; }
  details a { white-space: nowrap; }
</style>
