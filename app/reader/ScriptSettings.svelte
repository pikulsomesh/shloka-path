<script lang="ts">
  import { change, settings } from '../lib/settings.svelte'
  import { display } from '../lib/translit'

  const sample = 'śrī govindo hṛṣīkeśaḥ'
</script>

<fieldset>
  <legend>Letters</legend>
  <label>
    <input type="radio" name="script" checked={settings.script === 'roman'} onchange={() => change('script', 'roman')} />
    Roman
  </label>
  <label>
    <input type="radio" name="script" checked={settings.script === 'devanagari'} onchange={() => change('script', 'devanagari')} />
    Devanagari
  </label>
  {#if settings.script === 'roman'}
    <label>
      <input type="checkbox" checked={settings.longEO} onchange={(event) => change('longEO', event.currentTarget.checked)} />
      Mark long e and o as ē and ō
    </label>
  {/if}
  <p class={['sample', settings.script === 'devanagari' && 'deva']} lang={settings.script === 'devanagari' ? 'sa-Deva' : 'sa-Latn'}>
    {display(sample, settings.script, settings.longEO)}
  </p>
</fieldset>

<style>
  fieldset { border: 0; margin: 1.5rem 0; padding: 0; }
  legend { font: 700 1.35rem/1.2 var(--verse); padding: 0; margin-bottom: 0.4rem; }
  label { display: flex; align-items: center; gap: 0.7rem; min-height: 2.75rem; cursor: pointer; }
  input { width: 1.25rem; height: 1.25rem; accent-color: var(--mark); }
  .sample { font: 1.5rem/1.6 var(--verse); }
  .deva { font-family: var(--deva); }
</style>
