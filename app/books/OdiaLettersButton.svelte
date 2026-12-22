<script lang="ts">
  import { odia, odiaLetters, type OdiaLetters } from './odia-letters.svelte'

  const names = Object.entries(odiaLetters) as [OdiaLetters, (typeof odiaLetters)[OdiaLetters]][]
</script>

<label>
  <span>Letters</span>
  <select bind:value={odia.letters}>
    {#each names as [letters, { name }] (letters)}<option value={letters}>{name}</option>{/each}
  </select>
</label>

<style>
  label { display: flex; align-items: center; gap: 0.5rem; margin-inline-end: auto; color: var(--muted); }
</style>
