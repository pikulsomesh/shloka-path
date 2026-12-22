<script lang="ts">
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { show } from '../lib/settings.svelte'
  import { isBookId } from '../library/mine.svelte'
  import KeepButtons from './KeepButtons.svelte'
  import { saved } from './saved.svelte'
  import { findSubject } from './subject'

  let {}: { rest: string[] } = $props()

  // The list as it was when the page opened, newest first. What is taken off stays in sight until the learner leaves,
  // so that a tap by mistake can be undone.
  let listed = $state.raw(newestFirst())

  function newestFirst() {
    return Object.entries(saved.all).filter(([id]) => !isBookId(id)).sort(([, a], [, b]) => b.at - a.at).map(([id]) => id)
  }

  // Another tab may add to the list while this one is open.
  $effect(() => {
    const added = newestFirst().filter((id) => !listed.includes(id))
    if (added.length) listed = [...added, ...listed]
  })
</script>

<div class="top">
  <h1>Saved verses and notes</h1>
  {#if listed.length > 0}<ScriptButton />{/if}
</div>
{#if listed.length === 0}
  <p>Nothing here yet. Tap the heart beside a verse. To write a note, open a verse by its number, or tap a name.</p>
  <p><a class="filled" href="#/read">Open the verses</a></p>
{:else}
  <p class="quiet">Favourites follow you to your other devices if you turn on sync in <a class="within" href="#/settings">Settings</a>. Notes are private and stay only on this device. To move notes, export your progress and import the file on the other device.</p>
  <ul>
    {#each listed as id (id)}
      {const subject = $derived(findSubject(id))}
      <li>
        {#if subject}
          <a class="opens" href={subject.href}>
            <span class="title">{subject.title}</span>
            <span class="opening">{show(subject.opening)}{subject.name ? '' : ' …'}</span>
          </a>
          {#if subject.name}<p class="quiet"><Meaning source={nameSource(subject.name.about)} english={subject.name.about.meaning} /></p><TranslationNote of={[[nameSource(subject.name.about), subject.name.about.meaning]]} />{/if}
          <KeepButtons {id} what={subject.name ? 'name' : 'verse'} />
        {:else}
          <p>This verse is no longer in the app.</p>
          {#if saved.all[id]?.note}<p class="lost">{saved.all[id].note}</p>{/if}
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  ul { list-style: none; margin: 1rem 0; padding: 0; }
  li { padding: 1rem 0 0.5rem; border-top: 1px solid var(--line); }
  li > a { display: block; color: var(--ink); }
  .title { display: block; color: var(--muted); font-size: 0.9rem; }
  .opening { display: block; font: calc(1.35rem * var(--scale)) / 1.6 var(--script); overflow-wrap: anywhere; }
  .quiet { color: var(--muted); }
  .lost { white-space: pre-wrap; }
  @media (hover: hover) {
    li > a:hover .opening { color: var(--accent); }
  }
</style>
