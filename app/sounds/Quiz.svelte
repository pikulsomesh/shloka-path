<script lang="ts">
  import '../progress/buttons.css'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import type { Question } from './lessons'

  let { questions }: { questions: Question[] } = $props()

  /** The option tapped last, for each question. Nothing is counted or kept. */
  let tapped = $state<Record<number, number>>({})
</script>

{#each questions as { ask, options, sanskrit, answer, why }, q (q)}
  <div class="question" role="group" aria-labelledby="question-{q}">
    <p id="question-{q}" lang="en">{ask}</p>
    <div class="options">
      {#each options as option, o (o)}
        <button
          type="button"
          class={{ 'progress-button': true, sanskrit }}
          lang={sanskrit ? scripts[settings.script].lang : 'en'}
          aria-pressed={tapped[q] === o}
          onclick={() => (tapped[q] = o)}
        >{sanskrit ? show(option) : option}</button>
      {/each}
    </div>
    <p class="answer" role="status">
      {#if tapped[q] !== undefined}<strong>{tapped[q] === answer ? 'Yes.' : 'Not this one.'}</strong> {#if tapped[q] === answer}<span lang="en">{why}</span>{:else}Look again, and try another.{/if}{/if}
    </p>
  </div>
{/each}

<style>
  .question { margin: 1rem 0; }
  .options { display: flex; flex-wrap: wrap; gap: 0.6rem; }
  .sanskrit { font: 1.25rem/1.5 var(--script); }
  .answer { min-height: 1.55em; }
</style>
