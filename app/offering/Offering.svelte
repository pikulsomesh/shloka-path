<script lang="ts">
  import { progress } from '../progress/progress.svelte'
  import { loadForms, type OfferingFile } from './forms'
  import Say from './Say.svelte'
  import Start from './Start.svelte'

  /** Nothing, "say", or the number of a name to begin at. */
  let { rest }: { rest: string[] } = $props()

  let file = $state.raw<OfferingFile | null>(null)
  let failed = $state(false)
  void progress.open()
  loadForms().then((loaded) => (file = loaded), () => (failed = true))
</script>

{#if failed}
  <h1>The names, one by one</h1>
  <p>The names could not be loaded. Check your connection, then open this page again.</p>
  <p><a class="back" href="#/japa">Back to Japa</a></p>
{:else if file && progress.state !== 'loading'}
  {#if rest[0] === 'say'}<Say {file} />{:else}<Start {file} />{/if}
{/if}
