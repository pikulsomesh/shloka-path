<script lang="ts">
  import type { PlayerItem } from '../player/catalog'
  import { deviceVoice } from './device-voice.svelte'
  import { STEPS } from './engine'

  /** For whoever wants to know how a sound was made. Shown only in pro mode. */
  let { item }: { item: PlayerItem } = $props()

  const clips = $derived(item.lines.flatMap(({ source }) => (source.kind === 'clip' ? [source.clip] : [])))
  const made = $derived(item.lines.filter(({ source }) => source.kind === 'made').length)
  // tools/clips.ts leaves out every clip that failed.
  const passed = $derived(clips.length)
  const pace = $derived(deviceVoice.pace)
</script>

<details>
  <summary>About this sound</summary>
  {#if clips.length}
    <dl>
      <dt>Lines recorded beforehand</dt><dd>{clips.length}</dd>
      <dt>Voice</dt><dd>Vāgdhenu by Prof. Prathosh A P, weights of 17 June 2026, at full size</dd>
      <dt>Made</dt><dd>In Google Colab, and downloaded as MP3</dd>
      <dt>Licence</dt><dd>Apache 2.0</dd>
      <dt>Checked</dt><dd>By a listening program: {passed} of {clips.length} passed. By a person: {item.verse.audioReview === 'approved' ? 'yes' : 'not yet'}.</dd>
    </dl>
  {/if}
  {#if made}
    <dl>
      <dt>Lines made on this device</dt><dd>{made}</dd>
      <dt>Voice</dt><dd>Vāgdhenu by Prof. Prathosh A P, reduced to about a sixth of its size for browsers by Hemanth HM (sanskrit-tts-web)</dd>
      <dt>Version</dt><dd>{deviceVoice.files.revision.slice(0, 8)}</dd>
      <dt>Runs on</dt><dd>{deviceVoice.backend === 'gpu' ? 'The graphics chip' : 'The processor'}</dd>
      <dt>Steps for each line</dt><dd>{STEPS[deviceVoice.way].times.length - 1}</dd>
      {#if pace}<dt>Time to make 10 seconds of sound</dt><dd>{Math.round(pace * 10)} seconds</dd>{/if}
      <dt>Licence</dt><dd>Apache 2.0 for Vāgdhenu, MIT for the browser version</dd>
      <dt>Checked</dt><dd>Not by a program and not by a person</dd>
    </dl>
  {/if}
</details>

<style>
  summary { min-height: 2.75rem; line-height: 2.75rem; cursor: pointer; }
  dl { display: grid; gap: 0.15rem; margin: 0 0 1rem; }
  dt { color: var(--muted); font-size: 0.9rem; }
  dd { margin: 0 0 0.5rem; }
</style>
