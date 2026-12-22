<script lang="ts">
  import '../progress/buttons.css'
  import { keeping, step } from './keeping.svelte'

  const now = $derived(keeping.standing)
</script>

{#if keeping.vow && now?.next}
  <section class="card" aria-label="Your reading vow">
    <p><strong>{keeping.text?.title}</strong></p>
    {#if now.doneToday}
      <p>Done for today: {now.done} of {now.total}. <a class="go" href="#/vow">Your reading vow</a></p>
    {:else}
      <p>{step(keeping.vow.way, now.done + 1, now.total)}{keeping.part ? `: ${keeping.part}` : ''}</p>
      <p><a class="progress-button" href={keeping.href}>Continue your vow</a></p>
    {/if}
  </section>
{/if}

<style>
  p { margin: 0.25rem 0; }
  .progress-button { margin-top: 0.35rem; }
</style>
