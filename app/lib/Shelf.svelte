<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from './labels'
  import { shelves, usedLast } from './shelf.svelte'
  import type { Text } from './text'

  interface Props {
    title: string
    /** The text on the page now. */
    open: Text
    href: (text: Text) => string
    /** A few words beside a text, such as how much of it was learned. */
    note?: (text: Text) => string
    /** Something after the last shelf. */
    children?: Snippet
  }
  let { title, open, href, note, children }: Props = $props()

  const id = $props.id()
  const last = $derived(usedLast(open))
  let unfolded = $state(false)
</script>

{#snippet shelf(name: string, heading: string, texts: Text[])}
  <div class="shelf">
    <h2 id="{id}-{name}">{heading}</h2>
    <ul aria-labelledby="{id}-{name}">
      {#each texts as text (text.id)}
        {const said = $derived(note?.(text))}
        <li>
          <a href={href(text)} aria-current={text === open ? 'true' : undefined} onclick={() => (unfolded = false)}>{text.title}</a>
          {#if said}<span>{said}</span>{/if}
        </li>
      {/each}
    </ul>
  </div>
{/snippet}

<details bind:open={unfolded}>
  <summary>{title}</summary>
  {#if unfolded}
    <div class="shelves">
      {#if last.length > 0}{@render shelf('last', t('Used last'), last)}{/if}
      {#each shelves as { kind, title, texts } (kind)}{@render shelf(kind, t(title), texts)}{/each}
    </div>
    {@render children?.()}
  {/if}
</details>

<style>
  details { max-width: 40rem; border-block: 1px solid var(--line); }
  /* Two folds in a row share one line between them. */
  details + :global(details) { border-top: 0; }
  summary { min-height: 2.75rem; line-height: 2.75rem; cursor: pointer; }
  .shelves { columns: 16rem; column-gap: 2rem; }
  .shelf { break-inside: avoid; padding-bottom: 0.75rem; }
  h2 { margin: 0; padding-top: 0.25rem; color: var(--muted); font: 600 0.9rem/1.8 var(--ui); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: baseline; justify-content: space-between; gap: 0 1rem; }
  a, details > :global(a) { display: inline-block; padding: 0.6rem 0; line-height: 1.55; }
  a[aria-current] { color: var(--ink); font-weight: 600; text-decoration: none; }
  span { flex: none; color: var(--muted); font-size: 0.9rem; }
</style>
