<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { t } from '../lib/labels'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import '../progress/buttons.css'
  import { LAST, offeringLine, paces, readPace, type OfferingFile } from './forms'
  import { offering } from './place.svelte'

  let { file }: { file: OfferingFile } = $props()

  const place = $derived(offering.place)
  const begun = $derived(place.now > 1)
  const uncertain = $derived(file.names.filter(({ note }) => note))
  const shown = $derived(place.now === 1 ? file.names.slice(0, 2) : [file.names[place.now - 1]!])

  let wanted = $state<number | null>(null)

  function begin(event: SubmitEvent) {
    event.preventDefault()
    if (!wanted) return
    offering.start(wanted)
    location.hash = '#/offering/say'
  }
</script>

<p class="back"><a href="#/japa">Japa</a></p>
<div class="top"><h1>The names, one by one</h1><ScriptButton /></div>
<p>Say each of the thousand names with “oṃ” before it and “namaḥ”, a bow, after it. You can offer a flower or a tulasī leaf with each one.</p>

<section class="card" aria-label="Where you are">
  {#each shown as { n, roman } (n)}
    <p class="line" lang={scripts[settings.script].lang}>{show(offeringLine(roman))}</p>
  {/each}
  <p><a class="filled" href="#/offering/say">{begun ? `Continue from name ${place.now}` : 'Start'}</a></p>
  {#if begun}<p><button type="button" class="progress-button" onclick={() => offering.start(1)}>Go back to name 1</button></p>{/if}
  {#if offering.finished > 0}<p data-testid="finished">Finished {offering.finished === 1 ? 'once' : `${offering.finished} times`}.</p>{/if}
</section>

<Choice
  label="Move on by itself"
  options={paces.map((pace) => ({ value: String(pace), label: pace === 0 ? t('Off') : t`${pace} seconds` }))}
  bind:value={() => String(offering.pace), (value) => offering.setPace(readPace(Number(value)))}
/>

<form onsubmit={begin}>
  <label for="offering-from">Start at another name, 1 to {LAST}</label>
  <div>
    <input id="offering-from" type="number" inputmode="numeric" min="1" max={LAST} step="1" required bind:value={wanted} />
    <button class="progress-button">Start there</button>
  </div>
</form>

{#if file.review === 'unreviewed'}
  <h2>About these forms</h2>
  <p>
    <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
    After “oṃ”, a name changes its ending to mean “to Viṣṇu”: viṣṇuḥ becomes viṣṇave. Claude wrote all {LAST} forms by the rules of grammar. Nobody has checked them yet, and your own teacher’s form comes first.
  </p>
  <details>
    <summary>{uncertain.length} forms with a doubt or another choice</summary>
    <ul>
      {#each uncertain as { n, roman, note } (n)}
        <li><a href="#/name/{n}">Name {n}</a> <span class="sanskrit" lang={scripts[settings.script].lang}>{show(offeringLine(roman))}</span><br /><span lang="en">{note}</span></li>
      {/each}
    </ul>
  </details>
{/if}
<p class="quiet">Your place is part of your progress, so it follows you to your other devices when you are signed in. Saying the names to the end counts as a day of practice.</p>

<style>
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .back { margin: 0; }
  .back a { display: inline-block; line-height: 2.75rem; }
  .line { margin: 0 0 0.35em; font: calc(1.6rem * var(--scale)) / 1.6 var(--script); overflow-wrap: anywhere; }
  form { margin: 1.25rem 0; }
  form div { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 0.4rem; }
  input { width: 7rem; min-height: 2.75rem; padding: 0 0.9rem; border: 1px solid var(--line); border-radius: 1.4rem; background: var(--raised); color: var(--ink); }
  summary { line-height: 2.75rem; cursor: pointer; }
  li { margin: 0.5rem 0; }
  .sanskrit { font-family: var(--script); overflow-wrap: anywhere; }
  .quiet { color: var(--muted); }
</style>
