<script lang="ts" module>
  const ASKED = 'shloka-path-language-asked'

  function asked(): boolean {
    try {
      return localStorage.getItem(ASKED) !== null
    } catch {
      return true // It could not be remembered, and would come back every time.
    }
  }
</script>

<script lang="ts">
  import { tick } from 'svelte'
  import { welcome } from '../help/welcome.svelte'
  import { hasLabels } from '../lib/language.svelte'
  import { chooseLanguage, settings } from '../lib/settings.svelte'
  import { languages, type Language } from './languages'

  const all = Object.entries(languages) as [Language, (typeof languages)[Language]][]
  /** What the browser asks for, if the app has it. It is marked, but the app never changes its language by itself. */
  const likely = navigator.languages.map((tag) => tag.split('-')[0]!).find((code) => code in languages)
  let open = $state(!asked() && settings.meanings === 'en')
  let chosen = $state<Language>()
  let answer = $state<HTMLElement>()
  const now = $derived(chosen && (languages[chosen].own || languages[chosen].name))

  async function choose(language: Language) {
    chooseLanguage(language)
    chosen = language
    open = false
    try {
      localStorage.setItem(ASKED, 'yes')
    } catch {
      // Storage is blocked, so the choice lasts until the app closes.
    }
    // The button that was pressed is gone, so the keyboard goes on from the answer.
    await tick()
    answer?.focus()
  }
</script>

<!--
  At the top of a first visit, for people who may not read English: every language by its own name, and one tap. Whoever
  goes on without choosing keeps English. index.html draws the same buttons while the app loads.
-->
{#if open && (welcome.open || (likely && likely !== 'en'))}
  <div class="languages" role="group" aria-label="Choose your language">
    <p><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c-6 5.5-6 12.5 0 18M12 3c6 5.5 6 12.5 0 18" /></svg><span lang="en">Language</span> · <span lang="hi">भाषा</span> · <span lang="or">ଭାଷା</span></p>
    <div>
      {#each all as [code, { name, own }] (code)}
        <button type="button" class={['chip', { likely: code !== 'en' && code === likely }]} lang={code} onclick={() => choose(code)}>{own || name}</button>
      {/each}
    </div>
  </div>
{:else if chosen}
  <p class="chosen" role="status" tabindex="-1" bind:this={answer}>
    <strong lang={chosen}>{now}</strong>.
    {#if hasLabels(chosen) || chosen === 'en'}You can change the language at the top of every page.{:else}The meanings are in this language. Menus and buttons are in English. You can change the language at the top of every page.{/if}
  </p>
{/if}

<style>
  .likely { border-color: var(--accent); background: var(--accent-wash); }
  .chosen { outline: none; }
</style>
