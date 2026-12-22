<script lang="ts">
  import type { Snippet } from 'svelte'

  /** The panel for sharing something: a title, what to choose, and buttons that stay in sight at the foot. */
  interface Props {
    title: string
    onclose: () => void
    children: Snippet
    buttons: Snippet
    /** What the last button did. */
    message: string
  }
  let { title, onclose, children, buttons, message }: Props = $props()
  const id = $props.id()

  function open(dialog: HTMLDialogElement) {
    dialog.showModal()
    dialog.focus()
  }
</script>

<!-- The way back leads to another page, which the panel would cover. -->
<svelte:window onhashchange={onclose} />

<!-- Escape closes this alone, and not also the panel it was opened from. -->
<dialog
  {@attach open}
  {onclose}
  tabindex="-1"
  onclick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
  onkeydown={(event) => event.key === 'Escape' && event.stopPropagation()}
  aria-labelledby={id}
>
  <div class="body">
    <h2 {id}>{title}</h2>
    {@render children()}
    <footer>
      {@render buttons()}
      <button type="button" class="chip" onclick={(event) => event.currentTarget.closest('dialog')?.close()}>Close</button>
      <p role="status">{message}</p>
    </footer>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 34rem;
    max-height: 90dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1rem 1rem 0 0;
    background: var(--raised);
    color: var(--ink);
    overflow: auto;
    outline: none;
    text-align: start;
    overscroll-behavior: contain;
    scroll-padding-bottom: 8rem; /* the buttons that stay in sight */
  }
  dialog::backdrop { background: rgb(24 14 8 / 0.55); }
  @media (min-width: 48rem) {
    dialog { margin: auto; border-radius: 1rem; }
  }
  .body { padding: 1.25rem 1.25rem 0; }
  h2 { margin: 0 0 0.75rem; }
  footer {
    position: sticky;
    bottom: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin: 1rem -1.25rem 0;
    padding: 0.6rem 1.25rem max(0.6rem, env(safe-area-inset-bottom));
    background: var(--raised);
    border-top: 1px solid var(--line);
  }
  footer p { flex-basis: 100%; margin: 0; color: var(--muted); }
  footer p:empty { display: none; }
  footer :global(.filled:disabled) { opacity: 0.6; cursor: default; }
</style>
