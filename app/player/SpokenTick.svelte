<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import { languages } from '../meanings/languages'
  import { canSpeak, voiceFor } from './speak'

  let { spoken, onchange }: { spoken: boolean; onchange: (spoken: boolean) => void } = $props()
  const id = $props.id()

  // The list may arrive late, and it stays empty in a browser that does not tell which voices there are.
  let voices = $state.raw(canSpeak() ? speechSynthesis.getVoices() : [])
  $effect(() => {
    if (!canSpeak()) return
    const look = () => (voices = speechSynthesis.getVoices())
    look()
    speechSynthesis.addEventListener?.('voiceschanged', look)
    return () => speechSynthesis.removeEventListener?.('voiceschanged', look)
  })
  const language = $derived(languages[settings.meanings])
  const missing = $derived(voices.length > 0 && !voiceFor(voices, settings.meanings))
</script>

{#if canSpeak()}
  <div>
    <label>
      <input type="checkbox" checked={spoken} aria-describedby={id} onchange={(event) => onchange(event.currentTarget.checked)} />
      Read the meaning aloud after each verse
    </label>
    <div {id}>
      <p>In this device’s own voice, which may say Sanskrit names wrongly. Most of the meanings are unreviewed.</p>
      <p>On a phone or tablet this voice stops when the screen is off. The chanting then goes on without the meanings.</p>
      {#if missing}
        <p class="missing">This device has no voice for {language.own || language.name}, so translated meanings are passed over. You may be able to add a voice in the device’s settings.</p>
      {/if}
    </div>
  </div>
{/if}

<style>
  label { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; }
  input { flex: none; width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  p { margin: 0 0 0.35rem; color: var(--muted); }
  .missing { color: inherit; font-weight: 600; }
</style>
