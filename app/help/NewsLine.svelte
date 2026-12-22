<script lang="ts">
  import { t } from '../lib/labels'
  import { news, newest } from './news.svelte'

  const first = newest.notes[0]!
</script>

{#if news.unread}
  <p>New: {t(first.title)}. <a href="#/status">See what is new</a> <button type="button" onclick={() => news.close()}>Hide</button></p>
{/if}

<style>
  p { margin-top: 1.25rem; color: var(--muted); line-height: 2.75rem; }
  a { display: inline-block; margin-right: 1rem; }
  button { min-width: 2.75rem; min-height: 2.75rem; padding: 0; border: 0; background: none; color: var(--accent); text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
</style>
