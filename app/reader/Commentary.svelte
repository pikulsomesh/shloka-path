<script lang="ts">
  let { title, source, text }: { title: string; source: string; text: string } = $props()
</script>

<details>
  <summary>{title}</summary>
  <p lang="en">{text}</p>
  <p class="source">{source} The text comes from a machine scan and has not been checked against the book, so expect stray marks.</p>
</details>

<style>
  summary { cursor: pointer; line-height: 2.75rem; color: var(--accent); }
  p { margin: 0.35rem 0; }
  .source { color: var(--muted); font-size: 0.9rem; }
</style>
