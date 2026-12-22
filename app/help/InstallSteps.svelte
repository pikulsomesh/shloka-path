<script lang="ts">
  import { install, type Device } from './install.svelte'

  const guides: { device: Device; title: string; steps: string[] }[] = [
    {
      device: 'iphone',
      title: 'iPhone or iPad',
      steps: [
        'Open this page in Safari.',
        'Tap the Share button, a square with an arrow. If you cannot see it, tap the three dots beside the address first, then Share.',
        'Scroll down and tap Add to Home Screen.',
        'If you see Open as Web App, leave it on. Tap Add.',
      ],
    },
    {
      device: 'android',
      title: 'Android',
      steps: [
        'Open this page in Chrome.',
        'Tap the three dots beside the address.',
        'Tap Install and create shortcut, then Install. Some versions say Add to Home screen instead.',
        'Follow the steps on the screen.',
      ],
    },
    {
      device: 'computer',
      title: 'Computer',
      steps: [
        'In Chrome or Edge, click the install button at the right end of the address bar.',
        'In Safari on a Mac, open the File menu and choose Add to Dock.',
        'In Firefox on Windows, click the web apps button in the address bar. Firefox on a Mac or Linux cannot install apps yet, so use Chrome or Edge there, or keep a bookmark.',
      ],
    },
  ]
  const own = guides.find(({ device }) => device === install.device)!
  const others = guides.filter((guide) => guide !== own)
</script>

{#snippet list({ steps, device }: (typeof guides)[number])}
  {#if device === 'computer'}
    <ul>{#each steps as step (step)}<li>{step}</li>{/each}</ul>
  {:else}
    <ol>{#each steps as step (step)}<li>{step}</li>{/each}</ol>
  {/if}
{/snippet}

{#if install.installed}
  <p>You are using the installed app.</p>
{:else}
  <p>The app then has its own icon and opens without the browser’s bars. It is free, and there is no app store to go through.</p>
  {#if install.canAsk}
    <p><button class="filled" type="button" onclick={() => install.ask()}>Install Shloka Path</button></p>
  {:else}
    <h3>{own.title}</h3>
    {@render list(own)}
  {/if}
{/if}
{#if install.device === 'iphone' && !install.installed}
  <p>Do this before you start practising. On an iPhone the installed app keeps its own progress and settings, separate from Safari.</p>
{/if}
{#each others as guide (guide.device)}
  <details>
    <summary>{guide.title}</summary>
    {@render list(guide)}
  </details>
{/each}
<p>Open the app once while you are online. After that it also works without a connection.</p>

<style>
  h3 { margin-top: 1.25rem; font-size: 1.15rem; }
  ol, ul { max-width: 40rem; padding-left: 1.4rem; }
  li { margin: 0.35rem 0; }
  summary { line-height: 2.75rem; color: var(--accent); cursor: pointer; }
</style>
