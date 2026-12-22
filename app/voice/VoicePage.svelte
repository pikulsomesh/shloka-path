<script lang="ts">
  import { findVerse } from '../lib/text'
  import Marking from './Marking.svelte'
  import Recording from './Recording.svelte'
  import VoiceList from './VoiceList.svelte'

  /** #/voice lists the voices, #/voice/vsn-names-5 records that verse, and #/voice/vsn-names-5/file marks a long recording from there. */
  let { rest }: { rest: string[] } = $props()
  const found = $derived(rest[0] ? findVerse(rest[0]) : undefined)
</script>

{#if !found}
  <VoiceList />
{:else}
  <!-- Another verse starts afresh, with the microphone off. -->
  {#key rest.join('/')}
    {#if rest[1] === 'file'}<Marking {...found} />{:else}<Recording {...found} />{/if}
  {/key}
{/if}
