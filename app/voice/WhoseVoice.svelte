<script lang="ts">
  import { voices } from './voices.svelte'

  /** Which voice a new recording belongs to. An empty id is a new voice with the name in the field. */
  let { id = $bindable(), name = $bindable(), disabled = false }: { id: string; name: string; disabled?: boolean } = $props()

  // The voice in use, or the newest. The list may arrive after the page has opened.
  void voices.loaded.then(() => (id = (voices.find(voices.chosen) ?? voices.list.at(-1))?.id ?? ''))
</script>

{#if voices.list.length}
  <label>
    <span>Whose voice is it?</span>
    <select bind:value={id} {disabled}>
      {#each voices.list as voice (voice.id)}<option value={voice.id}>{voice.name}</option>{/each}
      <option value="">Someone else</option>
    </select>
  </label>
{/if}
{#if !id}
  <label>
    <span>{voices.list.length ? 'Their name' : 'Whose voice is it?'}</span>
    <input bind:value={name} placeholder="My voice" maxlength="40" autocomplete="off" {disabled} />
  </label>
{/if}

<style>
  label { display: grid; gap: 0.35rem; max-width: 24rem; margin: 1rem 0; }
  span { color: var(--muted); }
  select { width: 100%; }
  input { width: 100%; min-height: 2.75rem; padding: 0 0.6rem; border: 1px solid var(--line); border-radius: 0.5rem; background: var(--raised); font: inherit; }
</style>
