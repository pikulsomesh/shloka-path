<script lang="ts">
  import { onMount } from 'svelte'
  import { keepScreenOn } from '../ekadashi/wake-lock'
  import { t } from '../lib/labels'
  import Lotus from '../lib/Lotus.svelte'
  import '../progress/buttons.css'
  import { sharedSitting } from './sitting.svelte'

  const sitting = sharedSitting()
  const going = $derived(sitting.state === 'sitting')
  const message = $derived(
    { idle: '', sitting: '', paused: t('Paused'), over: t('The silence is over.'), failed: t('The bell could not be played.') }[sitting.state],
  )

  $effect(() => (going ? keepScreenOn(() => {}) : undefined))

  onMount(() => {
    // Opened again without a tap, nothing is running and no sound may start.
    if (sitting.state === 'idle') return location.replace('#/japa/sit')
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus({ preventScroll: true })
    return () => sitting.leave()
  })
</script>

<div class="page">
  <div class="row">
    <a href="#/japa/sit">Close</a>
    <h1>Quiet sitting</h1>
  </div>
  <div class="area">
    <div class="lotus"><Lotus /></div>
    <p class="message" role="status">{message}</p>
    {#if going || sitting.state === 'paused'}
      <p class="left" data-testid="left">{sitting.left === 1 ? t('1 minute left') : t`${sitting.left} minutes left`}</p>
    {/if}
  </div>
  <p class="buttons">
    {#if going}
      <button type="button" class="progress-button" onclick={() => sitting.pause()}>Pause</button>
    {:else if sitting.state === 'paused'}
      <button type="button" class="filled" onclick={() => sitting.resume()}>Go on</button>
    {:else}
      <a class="filled" href="#/japa/sit">{sitting.state === 'failed' ? 'Back' : 'Done'}</a>
    {/if}
  </p>
</div>

<style>
  .page { display: flex; flex-direction: column; min-height: calc(100dvh - 3.25rem - env(safe-area-inset-top)); max-width: 44rem; margin: 0 auto; }
  .row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
  .row a { justify-self: start; min-width: 2.75rem; line-height: 2.75rem; }
  h1 { font-size: 1.25rem; letter-spacing: 0; }
  .area {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    margin: 0.75rem 0 1rem;
    padding: 1.25rem;
    border-radius: 1.5rem;
    background: linear-gradient(150deg, var(--panel), var(--panel-end));
    text-align: center;
  }
  .lotus { width: clamp(7rem, 26dvh, 12rem); color: var(--action); opacity: 0.55; }
  .area p { margin: 0; }
  .message { min-height: 1.4em; font: 1.35rem/1.4 var(--verse); }
  .buttons { display: flex; justify-content: center; margin: 0; }
</style>
