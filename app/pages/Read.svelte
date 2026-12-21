<script lang="ts">
  import { tick } from 'svelte'
  import type { Verse, Word } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import { settings } from '../lib/settings.svelte'
  import { verses } from '../lib/text'
  import VerseView from '../reader/VerseView.svelte'
  import WordDetails from '../reader/WordDetails.svelte'

  let { verse: target }: { verse: number | null } = $props()

  let picked = $state.raw<{ verse: Verse; line: number; words: Word[] } | null>(null)

  const views = [
    { value: 'printed' as const, label: 'As printed' },
    { value: 'easy' as const, label: 'Easy to say' },
    { value: 'meaning' as const, label: 'By meaning' },
  ]

  $effect(() => {
    if (target) tick().then(() => document.getElementById(`verse-${target}`)?.scrollIntoView())
  })
</script>

<h1>Viṣṇu Sahasranāma</h1>
<p>Verses 1 to {verses.length} of the names. Tap a word for its parts and meaning.</p>
<p class="review">The word breaks marked “Unreviewed” have not been checked by a person yet.</p>

<div class="views">
  <Choice label="View" hideLabel options={views} bind:value={settings.view} />
</div>

{#each verses as verse (verse.id)}
  <VerseView {verse} onpick={(line, words) => (picked = { verse, line, words })} />
{/each}

{#if picked}
  <WordDetails {...picked} onclose={() => (picked = null)} />
{/if}

<style>
  .review { color: var(--muted); }
  .views { position: sticky; top: 0; z-index: 1; margin: 1rem 0 0; padding: 0.5rem 0; background: var(--paper); }
</style>
