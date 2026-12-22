<script lang="ts">
  import { saveScriptFont, useScriptFont } from '../lib/script-fonts'
  import { scripts, toScript } from '../lib/scripts'
  import { t } from '../lib/labels'
  import { settings, showIn } from '../lib/settings.svelte'
  import { progress } from '../progress/progress.svelte'
  import '../progress/buttons.css'
  import LessonPage from './LessonPage.svelte'
  import { lessonAt, lessons } from './lessons'
  import { kindOf, romanOf } from './letters'
  import { dueLetters, lastScript, lessonsDone } from './progress'
  import Review from './Review.svelte'
  import { courses, isCourse, type Course } from './scripts'

  /** Nothing, a script, or a script and then a lesson or "review". */
  let { rest }: { rest: string[] } = $props()

  const events = $derived(progress.saved.events)
  const course = $derived<Course>([rest[0], lastScript(events), settings.script].find(isCourse) ?? 'devanagari')
  const lesson = $derived(isCourse(rest[0]) ? lessonAt(rest[1]) : undefined)
  const done = $derived(lessonsDone(events, course))
  const next = $derived(lessons.find(({ id }) => !done.has(id)))
  const due = $derived(dueLetters(events, course, progress.today).length)
  const all = Object.keys(courses) as Course[]

  $effect.pre(() => useScriptFont(course))
  $effect(() => saveScriptFont(course))

  // One lesson to the next is the same page to the app, so it does not move to the top by itself.
  let shown: string | undefined
  $effect(() => {
    const now = rest[1] ?? ''
    if (shown !== undefined && shown !== now) {
      window.scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    shown = now
  })
</script>

{#if progress.state === 'loading'}
  <h1>Learn a script</h1>
{:else if rest[1] === 'review'}
  {#key course}<Review {course} />{/key}
{:else if lesson}
  {#key `${course}/${lesson.id}`}<LessonPage {course} {lesson} />{/key}
{:else}
  <h1>Learn a script</h1>
  <p>Twenty short lessons. The most common letters come first, and every word is one of the thousand names.</p>
  <nav aria-label="Script to learn">
    {#each all as one (one)}
      <a class={{ 'progress-button': true, chosen: one === course }} aria-current={one === course ? 'true' : undefined} href="#/learn-script/{one}">{t(scripts[one].name)}</a>
    {/each}
  </nav>
  <p>
    <a class="filled" href="#/learn-script/{course}/{(next ?? lessons[0]!).id}">
      {next ? `${done.size > 0 ? 'Continue' : 'Start'}: Lesson ${lessons.indexOf(next) + 1}` : 'Start again'}
    </a>
  </p>
  {#if due > 0}
    <p><a class="go" href="#/learn-script/{course}/review">{due === 1 ? '1 letter' : `${due} letters`} to look at again</a></p>
  {/if}

  {#each new Set(lessons.map(({ group }) => group)) as group (group)}
    <h2>{t(group)}</h2>
    <ul>
      {#each lessons as { id, letters, group: own }, i (id)}
        {#if own === group}
          <li>
            <a class="opens" href="#/learn-script/{course}/{id}">
              <span class="title">Lesson {i + 1}{#if done.has(id)}{' · '}<span class="done">Done</span>{/if}</span>
              <span class="shapes" data-script={course} lang={scripts[course].lang}>{letters.map((letter) => toScript(romanOf(letter), course)).join(' ')}</span>
              <span class="quiet" lang="sa-Latn">{letters.map((letter) => showIn('roman', kindOf(letter) === 'sign' ? letter.replace('+', '') : romanOf(letter))).join(', ')}</span>
            </a>
          </li>
        {/if}
      {/each}
    </ul>
  {/each}

  <p class="quiet">
    <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
    Claude wrote these lessons, and no reader of {t(scripts[course].name)} has checked them yet. For how each letter is said, see <a class="within" href="#/sounds">sounds and rhythm</a>.
  </p>
{/if}

<style>
  nav { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 1rem 0; }
  .chosen { border-color: var(--accent); background: var(--accent-wash); color: var(--accent); }
  ul { max-width: 40rem; margin: 0.5rem 0 1.5rem; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  li a { display: grid; gap: 0.1rem; padding: 0.7rem 0; color: var(--ink); }
  .title { font-weight: 600; }
  .shapes { font: 1.5rem/1.6 var(--script); word-spacing: 0.35em; }
  /* The typeface joins some vowel signs to their letter in an older way (ତି, ରା). Whoever is learning sees the plain signs. */
  :global([data-script='odia']:is(.shape, .shapes, summary)) { font-feature-settings: 'psts' 0; }
  .quiet { color: var(--muted); }
  .done { color: var(--accent); }
  .unreviewed { margin-right: 0.35rem; }
  @media (hover: hover) {
    li a:hover { background: var(--accent-wash); }
  }
</style>
