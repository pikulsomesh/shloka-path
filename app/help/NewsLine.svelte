<script lang="ts">
  import { t } from '../lib/labels'
  import { news, newest } from './news.svelte'

  const first = newest.notes[0]!
</script>

{#if news.unread}
  <p>New: {t(first.title)}. <a class="go" href="#/status">See what is new</a> <button type="button" class="chip" onclick={() => news.close()}>Hide</button></p>
{/if}

<style>
  p { margin-top: 1.25rem; color: var(--muted); }
  a { margin-right: 1rem; }
</style>
