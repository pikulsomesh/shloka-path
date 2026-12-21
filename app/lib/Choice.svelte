<script lang="ts" generics="T extends string">
  interface Props {
    label: string
    options: { value: T; label: string }[]
    value: T
    hideLabel?: boolean
  }
  let { label, options, value = $bindable(), hideLabel = false }: Props = $props()
  const group = $props.id()
</script>

<fieldset>
  <legend class={{ hidden: hideLabel }}>{label}</legend>
  <div class="options">
    {#each options as option (option.value)}
      <label>
        <input type="radio" name={group} value={option.value} bind:group={value} />
        <span>{option.label}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  legend { padding: 0; margin-bottom: 0.4rem; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .options { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--line); border-radius: 0.6rem; overflow: hidden; background: var(--raised); }
  label { position: relative; cursor: pointer; }
  input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
  span { display: block; padding: 0 clamp(0.6rem, 2.6vw, 0.9rem); line-height: 2.75rem; white-space: nowrap; }
  input:checked + span { background: var(--accent-wash); color: var(--accent); font-weight: 600; }
  input:focus-visible + span { outline: 3px solid var(--accent); outline-offset: -3px; border-radius: 0.6rem; }
  /* Three choices stay on one row of a small phone, even where the device's own letters are wide. */
  @media (max-width: 24rem) {
    span { padding: 0 0.5rem; font-size: 0.9rem; }
  }
</style>
