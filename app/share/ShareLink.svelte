<script lang="ts">
  /** A button that shares a page of the app, in a language and script chosen for the person who gets the link. */
  interface Props {
    label: string
    name: string
    /** The page to open. Without it, the page that the reader is on. */
    hash?: string
    /** Drawn as words among other links, and not as a small button. */
    plain?: boolean
  }
  let { label, name, hash, plain = false }: Props = $props()
  let shared = $state<string>()
</script>

<button type="button" class={plain ? 'plain' : 'chip'} aria-haspopup="dialog" onclick={() => (shared = hash ?? location.hash)}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7" /></svg>{label}
</button>
{#if shared !== undefined}
  {#await import('./LinkSheet.svelte') then { default: LinkSheet }}
    <LinkSheet heading={label} {name} hash={shared} onclose={() => (shared = undefined)} />
  {:catch}
    <p role="alert">Sharing could not be opened. Check your connection, then try again.</p>
  {/await}
{/if}

<style>
  button { gap: 0.4rem; }
  .plain { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0; border: 0; background: none; color: var(--muted); font: inherit; cursor: pointer; }
  @media (hover: hover) { .plain:hover { color: var(--accent); } }
  svg { width: 1.1rem; height: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
</style>
