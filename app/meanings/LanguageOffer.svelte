<script lang="ts" module>
  const ASKED = 'shloka-path-language-asked'
  /** Written in the language itself, because it is for people who may not read English. */
  const offers = {
    hi: { ask: 'क्या आप यह ऐप हिन्दी में देखना चाहेंगे?', yes: 'हिन्दी में दिखाएँ' },
    or: { ask: 'ଆପଣ ଏହି ଆପ୍‌ଟି ଓଡ଼ିଆରେ ଦେଖିବାକୁ ଚାହାନ୍ତି କି?', yes: 'ଓଡ଼ିଆରେ ଦେଖାନ୍ତୁ' },
  }
  const isOffered = (code: string): code is keyof typeof offers => code in offers

  function asked(): boolean {
    try {
      return localStorage.getItem(ASKED) !== null
    } catch {
      return true // It could not be remembered, and would come back every time.
    }
  }
</script>

<script lang="ts">
  import { settings } from '../lib/settings.svelte'

  let open = $state(!asked())
  const language = $derived(navigator.languages.map((tag) => tag.split('-')[0]!).find(isOffered))

  function answer(yes: boolean) {
    if (yes && language) {
      settings.meanings = language
      settings.menus = 'on'
    }
    open = false
    localStorage.setItem(ASKED, 'yes')
  }
</script>

<!-- Offered once, to somebody whose browser asks for Hindi or Odia. The app never changes its language by itself. -->
{#if open && language && settings.meanings === 'en'}
  <section class="card" lang={language}>
    <p>{offers[language].ask}</p>
    <button type="button" class="filled" onclick={() => answer(true)}>{offers[language].yes}</button>
    <button type="button" class="plain" lang="en" onclick={() => answer(false)}>Keep English</button>
  </section>
{/if}

<style>
  .card { margin-top: 1.25rem; }
  .plain { min-height: 2.75rem; margin-left: 0.75rem; border: 0; background: none; color: var(--accent); cursor: pointer; }
</style>
