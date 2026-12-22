<script lang="ts">
  import { hasLabels } from '../lib/language.svelte'
  import { t } from '../lib/labels'
  import type { Preset } from '../lib/preset'
  import { scripts, type Script } from '../lib/scripts'
  import { languages, type Language } from '../meanings/languages'

  /** How the app opens for the person who gets a link. The reader's own language and script do not change. */
  let { reader = $bindable() }: { reader: Required<Preset> } = $props()

  const id = $props.id()
  const allLanguages = Object.entries(languages) as [Language, (typeof languages)[Language]][]
  const allScripts = Object.entries(scripts) as [Script, (typeof scripts)[Script]][]
  const named = (own: string, name: string) => (own && own !== t(name) ? `${own} · ${t(name)}` : t(name))

  /** Whoever reads Odia most likely wants Odia letters. The other list can still say otherwise. */
  const chooseLanguage = (language: Language) => (reader = { language, script: languages[language].script })
</script>

<div class="reader">
  <div>
    <label for="{id}-language">Their language</label>
    <select id="{id}-language" bind:value={() => reader.language, chooseLanguage}>
      {#each allLanguages as [code, { name, own }] (code)}<option value={code}>{named(own, name)}</option>{/each}
    </select>
  </div>
  <div>
    <label for="{id}-script">Letters for the Sanskrit</label>
    <select id="{id}-script" bind:value={() => reader.script, (script) => (reader = { ...reader, script })}>
      {#each allScripts as [code, { name, own }] (code)}<option value={code}>{named(own, name)}</option>{/each}
    </select>
  </div>
</div>
<p>
  {#if reader.language === 'en' || hasLabels(reader.language)}
    The link opens the app this way.
  {:else}
    The link opens the app this way. Menus and buttons are in English.
  {/if}
</p>

<style>
  .reader { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr)); gap: 0.75rem 1rem; }
  .reader > div { min-width: 0; }
  label { display: block; margin-bottom: 0.3rem; }
  select { width: 100%; }
  p { margin: 0.5rem 0 0; color: var(--muted); font-size: 0.9rem; }
</style>
