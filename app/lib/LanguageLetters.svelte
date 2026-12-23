<script lang="ts">
  import { languages, type Language } from '../meanings/languages'
  import { t } from './labels'
  import { menuLanguage } from './language.svelte'
  import { useScriptFont } from './script-fonts'
  import { scripts, type Script } from './scripts'
  import { showIn } from './settings.svelte'

  /**
   * One choice for most people: the language. The verses then come in its letters. Other letters are a second step.
   * The values come from outside, so that the same choice can be made for somebody else, as in a link to share.
   */
  interface Props {
    language: Language
    script: Script
    onlanguage: (language: Language) => void
    onscript: (script: Script) => void
    /** Off for a book that is not in Sanskrit and has letters of its own. */
    letters?: boolean
    /** True while no language has been chosen, and the meanings come in that of the letters. */
    follows?: boolean
  }
  let { language, script, onlanguage, onscript, letters = true, follows = false }: Props = $props()

  const allLanguages = Object.entries(languages) as [Language, (typeof languages)[Language]][]
  const allScripts = Object.entries(scripts) as [Script, (typeof scripts)[Script]][]
  /** Open where the letters are not those of the language, so that nobody has to look for what they once changed. */
  let more = $state(false)
  $effect.pre(() => { if (script !== languages[language].script) more = true })
  $effect.pre(() => useScriptFont(script))

  /** The same short verse and what it means, so that the difference between the two choices can be seen. */
  const VERSE = 'oṃ namo bhagavate vāsudevāya'
  const meaning: Record<Language, string> = {
    en: 'I bow to the Lord, Vāsudeva.',
    hi: 'भगवान वासुदेव को प्रणाम।',
    or: 'ଭଗବାନ ବାସୁଦେବଙ୍କୁ ପ୍ରଣାମ।',
    bn: 'ভগবান বাসুদেবকে প্রণাম।',
    gu: 'ભગવાન વાસુદેવને પ્રણામ.',
    kn: 'ಭಗವಾನ್ ವಾಸುದೇವರಿಗೆ ನಮಸ್ಕಾರ.',
    ml: 'ഭഗവാൻ വാസുദേവന് നമസ്കാരം.',
    ta: 'பகவான் வாசுதேவருக்கு வணக்கம்.',
    te: 'భగవాన్ వాసుదేవునికి నమస్కారం.',
  }
  /** For whoever cannot read the menus as they are now. */
  const words = { en: 'Language', hi: 'भाषा', or: 'ଭାଷା' }
  const id = $props.id()
</script>

<h2 id="{id}-language">Language {#each Object.entries(words) as [code, word] (code)}{#if code !== menuLanguage()}{' '}<span class="also" lang={code}>{word}</span>{/if}{/each}</h2>
<div class="tiles" role="group" aria-labelledby="{id}-language">
  {#each allLanguages as [code, { name, own }] (code)}
    <button type="button" aria-pressed={code === language} lang={code} onclick={() => onlanguage(code)}>{own || name}</button>
  {/each}
</div>

{#if letters}
  <dl aria-live="polite">
    <div><dt>Verse</dt><dd class="verse" data-script={script} lang={scripts[script].lang}>{showIn(script, VERSE)}</dd></div>
    <div><dt>Meaning</dt><dd lang={language}>{meaning[language]}</dd></div>
  </dl>
  <details bind:open={more}>
    <summary>Verses in other letters</summary>
    <p>
      {#if follows}
        The verse sounds the same. The meaning comes in the language of the letters. To keep it in English, tap English above.
      {:else}
        The verse sounds the same, and the meaning stays in the language you chose. Only the letters of the verse change.
      {/if}
    </p>
    <div class="tiles" role="group" aria-label="Letters of the verses">
      {#each allScripts as [code, { name, own, lang }] (code)}
        <button type="button" aria-pressed={code === script} lang={own ? lang : undefined} onclick={() => onscript(code)}>{own || t('English letters')}</button>
      {/each}
    </div>
  </details>
{/if}

<style>
  h2 { margin: 0 0 0.6rem; font-size: 1.15rem; }
  .also { margin-left: 0.4rem; color: var(--muted); font-weight: 400; }
  .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
  button { min-width: 0; min-height: 2.75rem; padding: 0.2rem 0.25rem; border: 1px solid var(--line); border-radius: 0.75rem; background: none; color: var(--ink); font-size: 1.05rem; line-height: 1.3; cursor: pointer; }
  button[aria-pressed='true'] { border-color: var(--action); background: var(--action); color: var(--on-action); font-weight: 600; }
  @media (forced-colors: active) { button[aria-pressed='true'] { outline: 2px solid; } }
  dl { margin: 1rem 0 0.25rem; padding: 0.75rem 1rem; border-radius: 0.75rem; background: var(--accent-wash); }
  dl > div + div { margin-top: 0.4rem; }
  dt { color: var(--muted); font-size: 0.85rem; }
  dd { margin: 0; line-height: 1.5; }
  .verse { font: 400 1.25rem/1.6 var(--script); }
  summary { min-height: 2.75rem; line-height: 2.75rem; color: var(--accent); font-weight: 600; cursor: pointer; }
  p { margin: 0 0 0.6rem; color: var(--muted); }
</style>
