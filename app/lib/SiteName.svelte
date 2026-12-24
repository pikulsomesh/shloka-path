<script lang="ts">
  import { languages, type Language } from '../meanings/languages'
  import { settings } from './settings.svelte'

  /** The name of the app as it sounds, in the letters of each language. English has the Roman spelling with its mark, in classic capitals. */
  const names: Record<Language, string> = {
    en: 'Śloka Path',
    hi: 'श्लोक पथ',
    or: 'ଶ୍ଳୋକ ପଥ',
    bn: 'শ্লোক পথ',
    gu: 'શ્લોક પથ',
    kn: 'ಶ್ಲೋಕ ಪಥ',
    ml: 'ശ്ലോക പഥം',
    ta: 'சுலோகப் பாதை',
    te: 'శ్లోక పథం',
  }
  const script = $derived(languages[settings.meanings].script)
</script>

<span class={['site-name', { roman: script === 'roman' }]} data-script={script} lang={settings.meanings}>{names[settings.meanings]}</span>

<style>
  span { font: 400 1.2em/1 var(--script); }
  [data-script='tamil'] { font-size: 1em; } /* Its letters are wide. */
  @media (max-width: 59.99rem) {
    [data-script='tamil'] { font-size: 0.8em; }
  }
  .roman { font: 700 1em/1 var(--name); letter-spacing: 0.02em; }
</style>
