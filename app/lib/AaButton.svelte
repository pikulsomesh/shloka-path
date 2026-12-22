<script lang="ts">
  import { languages, type Language } from '../meanings/languages'
  import { openDialog } from './dialog'
  import { hasLabels } from './language.svelte'
  import ShareLink from '../share/ShareLink.svelte'
  import LanguageLetters from './LanguageLetters.svelte'
  import { chooseLanguage, chooseScript, settings } from './settings.svelte'

  /** Off on a book that is not in Sanskrit and has letters of its own. */
  let { letters = true, offer = false }: { letters?: boolean; /** Names the device's own language, for whoever cannot read English. */ offer?: boolean } = $props()
  const wanted = navigator.language.split('-')[0]!
  const likely = $derived(offer && settings.meanings === 'en' && settings.languageFrom === 'script' && wanted in languages ? languages[wanted as Language].own : '')
  let open = $state(false)
  let button: HTMLButtonElement
  let below = $state(0)
  let right = $state(0)
  /** How tall the panel would like to be, and the screen. */
  let wish = $state(0)
  let screen = $state(0)
  /** Below the button, or as much higher as it takes to show all of it. */
  const top = $derived(Math.max(8, Math.min(below, screen - wish - 12)))

  /** The panel hangs from the button, so that the page behind it is seen changing. */
  function place() {
    const box = button.getBoundingClientRect()
    below = Math.max(0, box.bottom)
    right = Math.max(0, document.documentElement.clientWidth - box.right)
  }

  function show(dialog: HTMLDialogElement) {
    place()
    openDialog(dialog)
  }
</script>

<svelte:window bind:innerHeight={screen} onhashchange={() => (open = false)} onresize={() => open && place()} />

<button bind:this={button} type="button" class="aa" aria-label="Language and letters" title="Language and letters" aria-haspopup="dialog" onclick={() => (open = true)}><span aria-hidden="true">Aa</span>{#if likely}<span class="likely" aria-hidden="true" lang={wanted}>{likely}</span>{/if}</button>

{#if open}
  <dialog
    {@attach show}
    onclose={() => (open = false)}
    onclick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    tabindex="-1"
    aria-label="Language and letters"
    style:--top="{top}px"
    style:--right="{right}px"
  >
    <div class="body" bind:offsetHeight={wish}>
      <LanguageLetters language={settings.meanings} script={settings.script} onlanguage={chooseLanguage} onscript={chooseScript} {letters} follows={settings.languageFrom === 'script'} />
      {#if settings.meanings !== 'en' && !hasLabels(settings.meanings)}<p>The meanings are in this language. Menus and buttons are in English.</p>{/if}
      <p class="share"><ShareLink label="Share the app" name="Shloka Path" hash="#/today" plain /></p>
      <button type="button" class="filled" onclick={(event) => event.currentTarget.closest('dialog')?.close()}>Done</button>
    </div>
  </dialog>
{/if}

<style>
  .aa { display: inline-flex; flex: none; align-items: center; justify-content: center; gap: 0.4rem; min-width: 2.75rem; height: 2.75rem; padding: 0; border: 0; background: none; color: var(--accent); font: 700 1.3rem/1 var(--verse); cursor: pointer; }
  .likely { font: 600 1rem/1 system-ui, sans-serif; white-space: nowrap; }
  dialog { position: fixed; inset: var(--top) max(0.5rem, var(--right)) auto auto; box-sizing: border-box; width: min(24rem, 100vw - 1rem); max-height: calc(100dvh - var(--top) - 0.5rem); margin: 0; padding: 0; overflow: auto; overscroll-behavior: contain; border: 1px solid var(--line); border-radius: 1rem; background: var(--raised); color: var(--ink); outline: none; text-align: start; box-shadow: 0 0.75rem 2rem rgb(24 14 8 / 0.25); }
  dialog::backdrop { background: rgb(24 14 8 / 0.2); }
  .body { padding: 1rem 1.25rem 1.25rem; }
  p { color: var(--muted); }
  .share { margin: 0; }
  .filled { display: block; width: 100%; margin-top: 0.75rem; }
  @media (max-width: 22.49rem) {
    .likely { display: none; }
  }
  @media (max-width: 29.99rem) {
    dialog { inset-inline: 0.5rem; }
  }
</style>
