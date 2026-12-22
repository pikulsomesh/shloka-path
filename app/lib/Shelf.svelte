<script lang="ts">
  import { tick, type Snippet } from 'svelte'
  import { t } from './labels'
  import LanguageTag from './LanguageTag.svelte'
  import { shelves, usedLast } from './shelves.svelte'
  import type { Text } from './text'

  interface Props {
    href: (text: Text) => string
    /** Folds the shelves away under these words. Without them, the shelves lie open. */
    fold?: string
    /** The text on the page now. */
    open?: Text
    /** A few words beside a text, such as how much of it was learned. */
    note?: (text: Text) => string
    /** Something after the last shelf. */
    children?: Snippet
  }
  let { href, fold, open, note, children }: Props = $props()

  const id = $props.id()
  const last = $derived(usedLast(open))
  let unfolded = $state(false)

  /** Starts the chosen text at its title, also for the keyboard, because the shelf goes away under the finger or key. */
  function choose(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return // It opens elsewhere.
    unfolded = false
    const begin = async () => {
      await tick()
      window.scrollTo(0, 0)
      const title = document.querySelector<HTMLElement>('main h1')
      title?.setAttribute('tabindex', '-1')
      title?.focus({ preventScroll: true })
    }
    if (event.currentTarget.hash === location.hash) void begin()
    else addEventListener('hashchange', begin, { once: true })
  }
</script>

{#snippet shelf(name: string, heading: string, texts: Text[])}
  <div class="shelf">
    <h2 id="{id}-{name}">{heading}</h2>
    <ul aria-labelledby="{id}-{name}">
      {#each texts as text (text.id)}
        {const said = $derived(note?.(text))}
        <li>
          <a href={href(text)} aria-current={text === open ? 'true' : undefined} onclick={choose}>{text.title}</a>
          <LanguageTag language={text.language} />
          {#if said}<span class="note">{said}</span>{/if}
        </li>
      {/each}
    </ul>
  </div>
{/snippet}

{#snippet all()}
  <div class="shelves">
    {#if last.length > 0}{@render shelf('last', t('Used last'), last)}{/if}
    {#each shelves as { kind, title, texts } (kind)}{@render shelf(kind, t(title), texts)}{/each}
  </div>
  {@render children?.()}
{/snippet}

{#if fold}
  <details bind:open={unfolded}>
    <summary>{fold}</summary>
    {#if unfolded}{@render all()}{/if}
  </details>
{:else}
  <div class="page">{@render all()}</div>
{/if}

<style>
  details { max-width: 40rem; border-block: 1px solid var(--line); }
  /* Two folds in a row share one line between them. */
  details + :global(details) { border-top: 0; }
  summary { min-height: 2.75rem; line-height: 2.75rem; cursor: pointer; }
  .page { margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid var(--line); }
  .shelves { columns: 17rem; column-gap: 2.5rem; }
  .shelf { break-inside: avoid; padding-bottom: 0.75rem; }
  h2 { margin: 0; padding-top: 0.25rem; color: var(--muted); font: 600 0.9rem/1.8 var(--ui); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.75rem; }
  a, details > :global(a), .page > :global(a) { display: inline-block; padding: 0.6rem 0; line-height: 1.55; }
  a[aria-current] { color: var(--ink); font-weight: 600; text-decoration: none; }
  .note { margin-left: auto; color: var(--muted); font-size: 0.9rem; }
</style>
