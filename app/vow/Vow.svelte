<script lang="ts">
  import '../progress/buttons.css'
  import { progress } from '../progress/progress.svelte'
  import { texts } from '../lib/text'
  import Family from './Family.svelte'
  import { findPart } from './family'
  import { keeping } from './keeping.svelte'
  import MakeVow from './MakeVow.svelte'
  import ReadPart from './ReadPart.svelte'
  import SharedPart from './SharedPart.svelte'
  import VowStanding from './VowStanding.svelte'

  /** Nothing for the vow, or "read" for what to read next, "family" to share out a reading, or "part" for one part of it. */
  let { rest }: { rest: string[] } = $props()

  const shared = $derived(rest[0] === 'part' ? findPart(texts, rest[1], rest[2]) : undefined)

  $effect(() => {
    void rest[0]
    window.scrollTo(0, 0)
  })
</script>

{#if shared}
  {#key shared}<SharedPart text={shared.text} verses={shared.verses} />{/key}
{:else if rest[0] === 'part'}
  <h1>Your part</h1>
  <p>This link does not lead to any verses. Part of it may be missing, or the app may need to be reloaded.</p>
  <p><a class="progress-button" href="#/read">Read</a></p>
{:else if rest[0] === 'family'}
  <Family rest={rest.slice(1)} />
{:else if progress.state === 'loading'}
  <h1>A reading vow</h1>
{:else if rest[0] === 'read' && keeping.standing?.next}
  <ReadPart />
{:else if keeping.vow}
  <VowStanding />
{:else}
  <MakeVow />
{/if}
