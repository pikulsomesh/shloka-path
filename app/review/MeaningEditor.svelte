<script lang="ts">
  let { parts = $bindable(), label, active, onactive }: { parts: string; label: string; active: boolean; onactive: () => void } = $props()

  const letters = [...'āīūṛṝḷṅñṭḍṇśṣṃḥ', '+']
  let input: HTMLInputElement

  function insert(letter: string) {
    input.setRangeText(letter === '+' ? ' + ' : letter, input.selectionStart ?? parts.length, input.selectionEnd ?? parts.length, 'end')
    parts = input.value
    input.focus()
  }
</script>

<div class="editor">
  <label>{label}: its parts, with + between them
    <input bind:this={input} bind:value={parts} lang="sa" autocapitalize="off" autocomplete="off" spellcheck="false" onfocus={onactive} /></label>
  {#if active}
  <div class="letters" role="group" aria-label="Letters for {label}">
    {#each letters as letter (letter)}
      <button type="button" onpointerdown={(event) => event.preventDefault()} onclick={() => insert(letter)}>{letter}</button>
    {/each}
  </div>
  {/if}
</div>

<style>
  .editor { margin-top: 1rem; }
  label { display: block; }
  input {
    display: block;
    width: 100%;
    max-width: 32rem;
    min-height: 2.75rem;
    margin-top: 0.3rem;
    padding: 0.3rem 0.6rem;
    border: 1px solid var(--muted);
    border-radius: 4px;
    background: var(--paper);
    color: var(--ink);
    font: 1.2rem var(--verse);
  }
  .letters { display: flex; flex-wrap: wrap; gap: 0.25rem; margin-top: 0.4rem; }
  button {
    min-width: 2.5rem;
    height: 2.75rem;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--raised);
    font: 1.2rem var(--verse);
    cursor: pointer;
  }
</style>
