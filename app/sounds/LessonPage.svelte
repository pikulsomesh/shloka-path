<script lang="ts">
  import { t as translate } from '../lib/labels'
  import { letterGroups } from '../help/letters'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { dandaAfter } from '../lib/metre'
  import { isVowel } from '../lib/sanskrit'
  import { scripts } from '../lib/scripts'
  import { settings, show, showIn } from '../lib/settings.svelte'
  import { recordedVerse } from '../player/source'
  import VersePlayer from '../player/VersePlayer.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import Changes from './Changes.svelte'
  import { inside, lineOf, meeting, wordExample } from './examples'
  import { finished } from './finished.svelte'
  import { lessons, type Lesson } from './lessons'
  import Quiz from './Quiz.svelte'
  import Syllables from './Syllables.svelte'
  import { syllablesOf } from './syllables'
  import VerseBeat from './VerseBeat.svelte'

  let { lesson }: { lesson: Lesson } = $props()

  const number = $derived(lessons.indexOf(lesson) + 1)
  const next = $derived(lessons[number])
  const last = $derived(lineOf(lesson.line.verse, lesson.line.line))
  const key = letterGroups.flatMap(({ letters }) => letters)
  const rows = (wanted: string[]) => wanted.map((letter) => key.find((row) => row.letter === letter)!)

  /** A letter in the learner's Indian script, or in Devanagari. A consonant needs an a after it. */
  const written = (letter: string) =>
    showIn(settings.script === 'roman' ? 'devanagari' : settings.script, isVowel(letter) ? letter : `${letter}a`)
  const lang = $derived(scripts[settings.script].lang)
  const letterScript = $derived(settings.script === 'roman' ? 'devanagari' : settings.script)
</script>

<p class="back"><a href="#/sounds">All lessons</a></p>
<div class="head"><h1 lang="en">{lesson.title}</h1><ScriptButton /></div>
<p class="quiet">Lesson {number} of {lessons.length} <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a></p>

{#each lesson.parts as part, p (p)}
  <section>
    {#if part.title}<h2 lang="en">{part.title}</h2>{/if}
    {#each part.text as text, t (t)}<p lang="en">{text}</p>{/each}
    {#if part.list}
      <ul class="points" lang="en">{#each part.list as item, i (i)}<li>{item}</li>{/each}</ul>
    {/if}
    {#if part.letters}
      <ul class="letters">
        {#each rows(part.letters) as { letter, say, example } (letter)}
          <li>
            <span class="letter"><b lang="sa-Latn">{showIn('roman', letter)}</b> <span class="own" data-script={letterScript} lang={scripts[letterScript].lang}>{written(letter)}</span></span>
            <span>{translate(say)}{#if example}<span class="sanskrit" {lang}>{show(example)}</span>{/if}</span>
          </li>
        {/each}
      </ul>
    {/if}
    {#if part.words}
      <ul class="words">
        {#each part.words.map(wordExample) as { form, meaning, where, href } (href)}
          <li><a {href}><span class="sanskrit" {lang}>{show(form)}</span> <span class="quiet">{#if meaning}<span lang="en">{meaning}</span> ·{' '}{/if}{where}</span></a></li>
        {/each}
      </ul>
    {/if}
    {#if part.ways}
      <dl lang="en">
        {#each part.ways as { who, say } (who)}<div><dt>{who}</dt><dd>{say}</dd></div>{/each}
      </dl>
    {/if}
    {#if part.weigh}
      {#each part.weigh as word (word)}<Syllables syllables={syllablesOf(word)} />{/each}
    {/if}
    {#if part.meetings}<Changes changes={part.meetings.map(meeting)} />{/if}
    {#if part.insides}<Changes changes={part.insides.map(inside)} />{/if}
    {#if part.beat}<VerseBeat />{/if}
  </section>
{/each}

<h2>Try it</h2>
<Quiz questions={lesson.questions} />

<h2>Say it aloud</h2>
<p>Now a line of verse {last.verse.number}. Go slowly, and pause at each hyphen.</p>
<div class="line">
  <SanskritLine line={last.line} view="easy" metre={last.verse.metre} end={dandaAfter(last.verse, lesson.line.line)} />
</div>
{#if recordedVerse(lesson.line.verse)}
  <p>Hear the whole verse:</p>
  <VersePlayer verse={lesson.line.verse} />
{/if}

<p class="onward">
  <a class="filled" href={next ? `#/sounds/${next.id}` : '#/sounds'} onclick={() => finished.add(lesson.id)}>
    {next ? `Next: ${next.title}` : 'Finish the course'}
  </a>
</p>

<style>
  .back { margin: 0 0 0.25rem; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .quiet { color: var(--muted); }
  .head + .quiet { margin-top: 0.25rem; }
  .unreviewed { margin-left: 0.5rem; }
  ul { max-width: 40rem; margin: 0.75rem 0; padding: 0; list-style: none; }
  .points { padding-left: 1.2rem; list-style: disc; }
  .points li { margin: 0.35rem 0; }
  .letters li { display: grid; grid-template-columns: 6rem 1fr; align-items: baseline; padding: 0.55rem 0; border-top: 1px solid var(--line); }
  .letter b { display: inline-block; min-width: 2.2rem; font: 700 1.35rem var(--verse); color: var(--accent); }
  .own { font: 1.2rem var(--script); color: var(--muted); }
  .sanskrit { font: 1.35rem/1.5 var(--script); overflow-wrap: anywhere; }
  .letters .sanskrit { display: block; font-size: 1.15rem; }
  .words { border-top: 1px solid var(--line); }
  .words li { border-bottom: 1px solid var(--line); }
  .words a { display: grid; padding: 0.55rem 0; color: var(--ink); text-decoration: none; }
  .words .quiet { font-size: 0.9rem; }
  dl { max-width: 40rem; margin: 0.75rem 0; }
  dl div { padding: 0.55rem 0 0.55rem 0.9rem; border-left: 3px solid var(--line); }
  dt { font-weight: 600; }
  dd { margin: 0.1rem 0 0; }
  .line { --line-size: 1.6rem; margin: 1rem 0; }
  .onward { margin: 2rem 0 1rem; }
  .onward .filled { padding-block: 0.6rem; line-height: 1.8rem; }
  @media (hover: hover) {
    .words a:hover { background: var(--accent-wash); }
  }
</style>
