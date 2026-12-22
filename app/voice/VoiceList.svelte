<script lang="ts">
  import '../progress/buttons.css'
  import { firstVerse } from '../player/source'
  import { playerSession } from '../player/session.svelte'
  import { VoiceFileError } from './file'
  import { VoiceError } from './store'
  import { voices } from './voices.svelte'
  import { t } from '../lib/labels'

  const session = playerSession()
  let message = $state('')
  let asking = $state('')
  let busy = $state(false)
  let picker: HTMLInputElement

  async function attempt(work: () => Promise<string>) {
    busy = true
    message = ''
    try {
      message = await work()
    } catch (error) {
      message = error instanceof VoiceError || error instanceof VoiceFileError ? error.message : t('That did not work. Reload the page and try again.')
    } finally {
      busy = false
    }
  }

  const verses = (count: number) => `${count} ${count === 1 ? 'verse' : 'verses'}`

  const save = (id: string, name: string) =>
    attempt(async () => {
      const url = URL.createObjectURL(await voices.toFile(id))
      const link = document.createElement('a')
      link.href = url
      link.download = `${name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'voice'}.shloka-voice`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      return t`${name} was sent to your downloads.`
    })

  async function bringIn() {
    const file = picker.files?.[0]
    if (!file) return
    await attempt(async () => {
      const voice = await voices.fromFile(file)
      session.chooseVoice(voice.id)
      return t`${voice.name} was added, with ${verses(voices.count(voice.id))}.`
    })
    picker.value = ''
  }

  const remove = (id: string, name: string) =>
    attempt(async () => {
      session.player.stop()
      await voices.remove(id)
      asking = ''
      return t`${name} was deleted from this device.`
    })
</script>

<h1>A voice you know</h1>
<p>Learn from your own chanting, or from a parent or teacher. Record a verse at a time, or bring in one long recording and mark its lines.</p>
<p><a class="progress-button main" href="#/voice/{firstVerse}">Record a verse</a></p>

{#if voices.list.length}
  <h2>Your voices</h2>
  <fieldset>
    <legend>The voice that plays</legend>
    <label><input type="radio" name="voice" checked={!voices.chosen} onchange={() => session.chooseVoice('')} /> Computer voice</label>
    {#each voices.list as { id, name } (id)}
      <div class="voice">
        <label><input type="radio" name="voice" checked={voices.chosen === id} onchange={() => session.chooseVoice(id)} /> {name}, {verses(voices.count(id))}</label>
        {#if asking === id}
          <p>Delete {name} and all its recordings from this device?</p>
          <div class="actions">
            <button type="button" class="progress-button" onclick={() => (asking = '')} disabled={busy}>Keep it</button>
            <button type="button" class="progress-button" onclick={() => remove(id, name)} disabled={busy}>Delete it</button>
          </div>
        {:else}
          <div class="actions">
            <button type="button" class="progress-button" aria-label="Save {name} to a file" onclick={() => save(id, name)} disabled={busy}>Save to a file</button>
            <button type="button" class="progress-button" aria-label="Delete {name}" onclick={() => (asking = id)} disabled={busy}>Delete</button>
          </div>
        {/if}
      </div>
    {/each}
  </fieldset>
  <p class="quiet">Verses that a voice has not recorded are played in the computer voice.</p>
{/if}

<h2>Keep a copy</h2>
<p>
  Recordings stay on this device. They are never sent anywhere and do not sync. A browser can clear them if space runs low, so save each
  voice to a file. The file also brings the voice to another device.
</p>
<button type="button" class="progress-button" onclick={() => picker.click()} disabled={busy}>Bring in a voice file</button>
<input bind:this={picker} type="file" onchange={bringIn} aria-label="Voice file" hidden />
<p class="message" role="status">{message}</p>

<style>
  .main { text-decoration: none; }
  fieldset { margin: 0; padding: 0; border: 0; }
  legend { color: var(--muted); }
  label { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; }
  input[type='radio'] { flex: none; width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  .voice { padding: 0.5rem 0; border-top: 1px solid var(--line); }
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 0.25rem 0 0.5rem; }
  .quiet { color: var(--muted); }
  .message { min-height: 1.55em; font-weight: 600; }
</style>
