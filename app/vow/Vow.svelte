<script lang="ts">
  import '../progress/buttons.css'
  import { progress } from '../progress/progress.svelte'
  import { keeping } from './keeping.svelte'
  import MakeVow from './MakeVow.svelte'
  import ReadPart from './ReadPart.svelte'
  import VowStanding from './VowStanding.svelte'

  /** Nothing for the vow, or "read" for what to read next. */
  let { rest }: { rest: string[] } = $props()

  $effect(() => {
    void rest[0]
    window.scrollTo(0, 0)
  })
</script>

{#if progress.state === 'loading'}
  <h1>A reading vow</h1>
{:else if rest[0] === 'read' && keeping.standing?.next}
  <ReadPart />
{:else if keeping.vow}
  <VowStanding />
{:else}
  <MakeVow />
{/if}
