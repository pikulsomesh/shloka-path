<script lang="ts">
  import { tick } from 'svelte'
  import { t } from '../lib/labels'
  import { scripts } from '../lib/scripts'
  import { keepLink, leaveLink, link, settings } from '../lib/settings.svelte'
  import { languages } from '../meanings/languages'

  /** On a page without the menu, where this is the first thing below the phone's clock. */
  let { alone }: { alone: boolean } = $props()

  /** The reader's own choices are named in their own letters, because the page may be in a language they cannot read. */
  const own = $derived.by(() => {
    if (!link.own) return ''
    const language = languages[link.own.meanings]
    const script = scripts[link.own.script]
    const letters = script.own || script.name
    const name = language.own || language.name
    return name === letters ? name : `${name} · ${letters}`
  })

  async function answer(how: () => void) {
    how()
    // The button that was pressed is gone, so the keyboard goes on from the page.
    await tick()
    document.querySelector('main')?.focus({ preventScroll: true })
  }
</script>

<!-- Only for a reader who had made their own choices. Somebody new simply gets what the link asks for. -->
{#if link.own}
  <aside class={{ alone }} aria-label="Language of this link">
    <p>This link is set to {t(languages[settings.meanings].name)}, with {t(scripts[settings.script].name)} letters.</p>
    <div>
      <button type="button" class="chip" onclick={() => answer(keepLink)}>Keep it</button>
      <button type="button" class="chip" onclick={() => answer(leaveLink)}>Back to {own}</button>
    </div>
  </aside>
{/if}

<style>
  aside { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1.5rem; max-width: var(--page); margin: 0.5rem auto 0; padding: 0.6rem 1.25rem; background: var(--accent-wash); }
  .alone { max-width: none; margin-top: 0; padding-top: max(0.6rem, var(--above)); }
  p { margin: 0; }
  div { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  @media print { aside { display: none; } }
</style>
