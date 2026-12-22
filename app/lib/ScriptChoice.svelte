<script lang="ts">
  import { t } from './labels'
  import { scripts, type Script } from './scripts'
  import { chooseScript, settings } from './settings.svelte'

  const id = $props.id()
  const names = Object.entries(scripts) as [Script, (typeof scripts)[Script]][]

  /** What a reader of these scripts should know before trusting the spelling. */
  // labels
  const notes: Partial<Record<Script, string>> = {
    bengali: 'Bengali has one letter for v and b, so check with Roman when you are unsure.',
    odia: 'Odia prints most v sounds with the letter for b, so check with Roman when you are unsure.',
    tamil: 'Raised numbers show sounds that Tamil has no letter for: க is k, க² is kh, க³ is g and க⁴ is gh.',
  }
  const note = $derived(notes[settings.script])
  /** The scripts that have lessons. */
  const lessons = $derived(settings.script === 'devanagari' || settings.script === 'odia')
</script>

<div>
  <label for={id}>Script</label>
  <select {id} bind:value={() => settings.script, chooseScript} aria-describedby={note ? `${id}-note` : undefined}>
    {#each names as [script, { name, own }] (script)}
      <option value={script}>{own ? `${t(name)} · ${own}` : t(name)}</option>
    {/each}
  </select>
  {#if note}<p id="{id}-note">{t(note)} <a class="go" href="#/help/scripts">More about scripts</a></p>{/if}
  {#if lessons}<p><a class="go" href="#/learn-script/{settings.script}">Learn to read {t(scripts[settings.script].name)}</a></p>{/if}
</div>

<style>
  label { display: block; margin-bottom: 0.4rem; }
  select {
    min-height: 2.75rem;
    max-width: 100%;
    padding: 0 0.9rem;
    color: var(--ink);
    background: var(--raised);
    border: 1px solid var(--muted);
    border-radius: 0.6rem;
  }
  p { color: var(--muted); }
</style>
