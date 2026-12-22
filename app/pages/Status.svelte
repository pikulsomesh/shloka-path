<script lang="ts">
  import roadmap from '../../content/roadmap.json'
  import { t } from '../lib/labels'

  // labels
  const words: Record<string, string> = {
    live: 'Live', next: 'Next', later: 'Later',
  }
</script>

<h1>What is new and next</h1>
<ol>
  {#each roadmap.milestones as item (item.id)}
    <li data-state={item.state}>
      <span class="state">{t(words[item.state]!)}</span>
      <span>{item.title}</span>
    </li>
  {/each}
</ol>
<p class="build">This copy: <code data-testid="commit">{__COMMIT__}</code></p>

<style>
  ol { list-style: none; margin: 1.5rem 0; padding: 0; border-top: 1px solid var(--line); }
  li { display: grid; grid-template-columns: 4rem 1fr; padding: 0.7rem 0; border-bottom: 1px solid var(--line); }
  .state { color: var(--muted); }
  [data-state='live'] .state { color: var(--accent); font-weight: 600; }
  .build { color: var(--muted); }
</style>
