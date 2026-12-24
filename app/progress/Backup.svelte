<script lang="ts">
  import { forgetArrivals } from '../lib/local'
  import { thisDevice } from '../lib/this-device.svelte'
  import './buttons.css'
  import { carryNow } from '../carry/carry'
  import { withoutRemoved } from '../carry/reconcile'
  import { deleteAllTakes } from '../coach/takes'
  import { dayOf } from './days'
  import { FormatError, parseProgress } from './format'
  import { noteExport, progress } from './progress.svelte'
  import { keptInFile } from '../saved/format'
  import { saved } from '../saved/saved.svelte'
  import { resetSettings } from './settings-link.svelte'
  import { deviceVoice } from '../device-voice/device-voice.svelte'
  import { voices } from '../voice/voices.svelte'
  import { t } from '../lib/labels'

  let message = $state('')
  let asking = $state(false)
  let busy = $state(false)
  let picker: HTMLInputElement

  /** What other pages keep about the learner on this device. */
  const placesAndChoices = ['shloka-path-city', 'shloka-path-city-days-ekadashi', 'shloka-path-city-days-festivals', 'shloka-path-ekadashi-keeps', 'shloka-path-ekadashi-place', 'shloka-path-ekadashi-view', 'shloka-path-reading-place', 'shloka-path.player', 'shloka-path-exported', 'shloka-path-own-verses', 'shloka-path-japa', 'shloka-path-sitting', 'shloka-path-sounds', 'shloka-path-birth-star', 'shloka-path-texts', 'shloka-path-text-places', 'shloka-path-speech-trial']

  function clearDevice() {
    thisDevice.choose('auto')
    forgetArrivals()
    try {
      for (const key of placesAndChoices) {
        localStorage.removeItem(key)
        // Pages listen for changes from other tabs, which arrive in the same way.
        dispatchEvent(new StorageEvent('storage', { key }))
      }
    } catch {
      // Storage is blocked, so there was nothing to clear.
    }
  }

  /** Somebody can press a button before the saved progress has been opened. */
  async function saving() {
    await progress.open()
    if (!progress.store) throw new FormatError(t('This browser is not letting the app save, so there is nothing to export, import or delete.'))
    return progress.store
  }

  async function attempt(work: () => Promise<string>, failed: string) {
    busy = true
    message = ''
    try {
      message = await work()
    } catch (error) {
      message = error instanceof FormatError ? error.message : failed
    } finally {
      busy = false
    }
  }

  const exportFile = () =>
    attempt(async () => {
      const store = await saving()
      // A place that has only just moved belongs in the file too.
      await carryNow()
      const now = Date.now()
      const name = `shloka-path-progress-${dayOf(now)}.json`
      const url = URL.createObjectURL(new Blob([JSON.stringify({ ...withoutRemoved(await store.read()), kept: saved.all })], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = name
      link.click()
      noteExport(now)
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      return t`Your progress was sent to your downloads as ${name}.`
    }, t('Your progress could not be exported. Try again.'))

  async function importFile() {
    const file = picker.files?.[0]
    if (!file) return
    await attempt(async () => {
      const text = await file.text()
      let data: unknown
      try {
        data = JSON.parse(text)
      } catch {
        throw new FormatError(t('This is not a Shloka Path progress file.'))
      }
      const progressInFile = parseProgress(data)
      const kept = keptInFile(data)
      const added = await (await saving()).importFile(progressInFile)
      const keptAdded = saved.add(kept)
      const history = added === 0
        ? t('Everything in your practice history was already here.')
        : added === 1
          ? t('1 new entry was added to your practice history.')
          : t`${added} new entries were added to your practice history.`
      if (keptAdded === 0) return t`Imported. ${history}`
      return keptAdded === 1 ? t`Imported. ${history} 1 favourite or note was added.` : t`Imported. ${history} ${keptAdded} favourites and notes were added.`
    }, t('The file could not be imported. Nothing was changed.'))
    // Lets the same file be chosen again.
    picker.value = ''
  }

  const remove = () =>
    attempt(async () => {
      const store = await saving()
      // Always, because this page may not know of a recording made in another tab, or of one it failed to list.
      await voices.removeAll()
      await deleteAllTakes()
      await deviceVoice.remove()
      await store.clear()
      resetSettings()
      clearDevice()
      saved.clear()
      asking = false
      return t('Your progress was deleted.')
    }, t('Your progress could not be deleted. Try again.'))
</script>

<section aria-labelledby="backup-heading">
  <h2 id="backup-heading">Your progress</h2>
  <p><a class="reached go" href="#/progress">How far you have come</a></p>
  <p>
    Your progress is saved in this browser, which may clear it if space runs low. Export a file to keep a copy, or to
    import on another device. Importing adds to what is there and never removes anything. The file holds your favourites,
    playlists and notes too, so anyone who opens it can read them.
  </p>
  <div class="actions">
    <button type="button" class="progress-button" onclick={exportFile} disabled={busy}>Export my progress</button>
    <button type="button" class="progress-button" onclick={() => picker.click()} disabled={busy}>Import a file</button>
    <input bind:this={picker} type="file" accept=".json,application/json" onchange={importFile} aria-label="Progress file" hidden />
  </div>

  {#if asking}
    <div class="confirm" role="group" aria-label="Delete my data">
      <p>
        This deletes your practice history, streak, settings, reading places, playlists, favourites, notes, unfinished japa rounds, birth star, chosen city, the verses you pasted and the voices you recorded.
        Export a file first if you might want your history, settings, playlists, favourites and notes back. The file does not hold your birth star, chosen city, pasted verses, unfinished rounds or recorded voices. Saved audio and any answers from review mode stay on this device.
        If you use sync, everything that syncs is deleted from your other devices too. Notes on them stay.
      </p>
      <div class="actions">
        <button type="button" class="progress-button" onclick={() => (asking = false)} disabled={busy}>Keep my data</button>
        <button type="button" class="progress-button delete" onclick={remove} disabled={busy}>Delete it all</button>
      </div>
    </div>
  {:else}
    <div class="actions">
      <button type="button" class="progress-button" onclick={() => { message = ''; asking = true }} disabled={busy}>Delete my data</button>
    </div>
  {/if}

  <p class="message" role="status">{message}</p>
</section>

<style>
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1rem 0; }
  .confirm { margin: 1rem 0; padding: 0.4rem 1rem; border-left: 3px solid var(--accent); background: var(--accent-wash); }
  .delete { border-color: var(--accent); font-weight: 600; }
  .message { color: var(--muted); min-height: 1.55em; }
</style>
