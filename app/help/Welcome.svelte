<script lang="ts">
  import { texts } from '../lib/text'
  import { install } from './install.svelte'
  import { welcome } from './welcome.svelte'

  const first = texts[0]!.verses.find((verse) => verse.section === 'names' && verse.number === 1) ?? texts[0]!.verses[0]!
  const close = () => welcome.close()
</script>

{#if welcome.open}
  <section aria-labelledby="welcome-title">
    <h2 id="welcome-title">New here?</h2>
    <p>Long Sanskrit words are split into short pieces. Say the pieces in a row and you have the whole line. Tap any word to see what it means.</p>
    <p><a class="start" href="#/read/{first.id}" onclick={close}>Start with verse 1</a></p>
    <ul>
      <li><a href="#/help/marks" onclick={close}>How to read the marks</a></li>
      {#if !install.installed && install.device !== 'computer'}
        <li><a href="#/help/install" onclick={close}>Put it on your phone</a></li>
      {/if}
      <li><button type="button" onclick={close}>Not now</button></li>
    </ul>
  </section>
{/if}

<style>
  section { margin: 1.5rem 0; padding: 1.1rem 1.25rem 0.6rem; border: 1px solid var(--line); border-radius: 0.8rem; background: var(--raised); }
  h2 { margin: 0; }
  .start {
    display: inline-block;
    margin: 0.4rem 0 0;
    padding: 0 1.4rem;
    line-height: 3rem;
    border-radius: 0.6rem;
    background: var(--ink);
    color: var(--paper);
    text-decoration: none;
    font-weight: 600;
  }
  ul { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin: 0.25rem 0 0; padding: 0; list-style: none; }
  a, button { line-height: 2.75rem; }
  button { padding: 0; border: 0; background: none; color: var(--muted); text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
</style>
