<script lang="ts">
  import { onDestroy } from 'svelte'
  import { show } from '../lib/settings.svelte'
  import { sharedPlayer } from '../player/player.svelte'
  import { clipAddress, type WordClip } from './words'

  let { clip }: { clip: WordClip } = $props()
  let audio: HTMLAudioElement | undefined
  let failed = $state(false)

  function play() {
    sharedPlayer().pause()
    failed = false
    audio ??= new Audio(clipAddress(clip))
    audio.currentTime = 0
    audio.play().catch((error: DOMException) => (failed = error.name !== 'AbortError'))
  }
  onDestroy(() => audio?.pause())
</script>

<p>
  <button type="button" onclick={play}><span aria-hidden="true">▶</span> Hear {show(clip.text)}</button>
  <small role="status">{failed ? 'This recording could not be played. Check the connection.' : 'Unreviewed recording'}</small>
</p>

<style>
  p { margin: 0 0 1rem; }
  button { max-width: 100%; min-height: 2.75rem; padding: 0.4rem 1.1rem; border: 1px solid var(--accent); border-radius: 1.4rem; background: none; color: var(--accent); text-align: start; overflow-wrap: anywhere; cursor: pointer; }
  small { display: block; margin-top: 0.3rem; color: var(--muted); }
</style>
