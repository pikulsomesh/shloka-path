<script lang="ts">
  import { isOn, upcoming, whenIs } from '../ekadashi/calendar'
  import Days from '../ekadashi/Days.svelte'
  import StartReading from '../ekadashi/StartReading.svelte'
  import { currentDay } from '../ekadashi/today.svelte'
  import { install } from '../help/install.svelte'
  import { welcome } from '../help/welcome.svelte'
  import { t } from '../lib/labels'
  import Lotus from '../lib/Lotus.svelte'
  import { onArrival } from '../lib/local'
  import { linksOn } from '../lib/plugins'
  import { scripts } from '../lib/scripts'
  import { settings } from '../lib/settings.svelte'
  import { findVerse, texts } from '../lib/text'
  import { titleInScript } from '../lib/titles'
  import { languages } from '../meanings/languages'
  import type { Step } from '../progress/format'
  import { progress } from '../progress/progress.svelte'
  import { account } from '../sync/account-window.svelte'
  import { syncEnabled } from '../sync/config'
  import { syncing } from '../sync/sync.svelte'
  import { nextLessonIn, titleOf } from '../progress/verses'
  import { KEY as PLACE, lastPlace } from '../reader/place'

  // labels
  const doing: Record<Step, string> = {
    hear: 'hear it', pieces: 'say it in pieces', line: 'say whole lines', memory: 'recite it from memory',
  }

  const day = currentDay()
  const ekadashi = $derived(upcoming(day.value)[0])
  const onTheDay = $derived(ekadashi && isOn(ekadashi, day.value))
  const lesson = $derived(nextLessonIn(progress.text, progress.done))
  const started = $derived(progress.done.size > 0)
  const first = texts[0]!.verses.find((verse) => verse.id === 'vsn-names-1')!
  let place = $state(lastPlace()?.id)
  $effect(() => onArrival([PLACE], () => (place = lastPlace()?.id)))
  const reading = $derived(findVerse(place ?? '') ?? { verse: first, text: texts[0]! })

  const greeting = $derived(welcome.open && !started)
  // The text that the card is about, by name, in the reader's letters. For Roman letters the name is in Devanagari.
  const text = $derived(onTheDay || greeting ? texts[0]! : !started ? reading.text : ((lesson && findVerse(lesson.verse.id)?.text) ?? texts[0]!))
  const script = $derived(settings.script === 'roman' ? 'devanagari' : settings.script)
  // Where the menus are in Hindi or Odia, the title below can hold the name in the same letters. Then it stands there only.
  const inTitle = $derived(!onTheDay && !started && text.title !== text.name && languages[settings.meanings].script === script)
  const name = $derived(inTitle ? undefined : titleInScript(text.name, script))
</script>

<!-- The one main thing to do today. -->
<section aria-label="Start here">
  <div class="flower"><Lotus /></div>
  {#if name}<p class="words" lang={scripts[script].lang} data-script={script}>{name}</p>{/if}
  {#if ekadashi && onTheDay}
    <h2>{t(ekadashi.name)} Ekadashi is {whenIs(ekadashi, day.value)}</h2>
    <Days date={ekadashi} />
    <StartReading />
    <span class="more"><a class="chip" href="#/ekadashi">Dates and times</a>{#each linksOn('ekadashi') as { href, label } (href)}<a class="chip" {href}>{label}</a>{/each}</span>
  {:else if greeting}
    <p class="new">New here? Start with the button below.</p>
    <h2>Learn to recite the Viṣṇu Sahasranāma</h2>
    <p>Long Sanskrit words are split into short pieces. Say the pieces in a row and you have the whole line.</p>
    <a class="filled" href="#/read/{first.id}" onclick={() => welcome.close()}>Start with verse 1</a>
    <span class="more">
      <a class="chip" href="#/library">See every book</a>
      <a class="chip" href="#/help/marks">How to read the marks</a>
      {#if !install.installed}<a class="chip" href="#/help/install">Install the app</a>{/if}
      <button type="button" class="chip" onclick={() => welcome.close()}>Not now</button>
    </span>
    {#if syncEnabled && !syncing.signedIn}
      <!-- Like the other things to press here, it comes once the app has loaded. index.html shows only the paragraphs. -->
      <div class="account">
        More than one device? <button type="button" onclick={() => account.show()}>Sign in or sign up</button> to use the same
        progress on each. The app works without it too.
      </div>
    {/if}
  {:else if progress.state === 'loading'}
    <h2>{reading.text.title}</h2>
  {:else if !started}
    <!-- Lessons are offered below, but nobody is pushed towards them. -->
    <h2>{reading.text.title}</h2>
    <p>Every verse in easy pieces. Tap a word for its meaning.</p>
    <a class="filled" href="#/read/{reading.verse.id}">{reading.verse.number ? (reading.verse === first ? `Start reading: Verse ${reading.verse.number}` : `Continue reading: Verse ${reading.verse.number}`) : reading.verse === first ? 'Start reading' : 'Continue reading'}</a>
  {:else if lesson}
    <h2>Your next lesson</h2>
    <p>Next step: {t(doing[lesson.step])}.</p>
    <a class="filled" href="#/practise/{lesson.verse.id}">Continue: {titleOf(lesson.verse)}</a>
  {:else}
    <h2>You have finished every lesson</h2>
    <StartReading />
  {/if}
</section>

<style>
  section {
    position: relative;
    isolation: isolate;
    overflow: clip; /* A hidden overflow could still be scrolled sideways, by a key or by a tap that moves the page. */
    min-height: 15rem;
    margin: 1rem 0 1.25rem;
    padding: 1.5rem;
    border-radius: 1.5rem;
    background: linear-gradient(150deg, var(--panel), var(--panel-end));
  }
  .flower { position: absolute; z-index: -1; top: -5rem; right: -5rem; width: 17rem; color: var(--action); opacity: 0.16; }
  .words { margin: 0 0 1rem; font: 1.6rem/1.5 var(--script); }
  h2 { margin: 0 0 0.5rem; font-size: 1.75rem; }
  p { margin: 0 0 1.1rem; }
  section :global(.filled) { margin-right: 1.25rem; }
  .new { margin: 0 0 0.35rem; font-weight: 600; }
  .account { margin: 0.5rem 0 0; }
  .account button { padding: 0; border: 0; background: none; color: var(--ink); line-height: inherit; text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
  .more { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
</style>
