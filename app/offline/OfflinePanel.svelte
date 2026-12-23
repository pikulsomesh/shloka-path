<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { everythingSaved } from '../lib/offline'
  import { removeClips, removeSome, removeStaleClips, savedClips, saveClips, type Clip, type SaveResult } from './audio'
  import { dataKept, keepData, type Kept } from './storage'
  import { books } from '../books/list'
  import { t } from '../lib/labels'
  import { findText, texts } from '../lib/text'
  import type { ClipFiles } from '../player/clips'

  // A glob, unlike an import, allows for the file not being there yet.
  const load = Object.values(import.meta.glob<ClipFiles>('../../content/audio/clips.json', { import: 'default', query: '?files' }))[0]
  /** The clips of each text and long book, in the order of the shelf. Missing until the list is here. */
  let works = $state.raw<{ id: string; title: string; clips: Clip[] }[]>()
  const clips = $derived(works?.flatMap((work) => work.clips) ?? [])

  const notSaved = $derived(t('The app and its text are not saved yet. Stay connected for a moment, or reload the page.'))
  const mostSaved = $derived(t`${9999} of ${clipCount(9999)} saved on this device.`)
  let app = $state<'checking' | 'saved' | 'not-saved' | 'unsupported'>('checking')
  let kept = $state<Kept>()
  let refused = $state(false)
  let saved = $state.raw<Set<string>>()
  let done = $state(0)
  let saving = $state.raw<AbortController>()
  let message = $state('')

  let cancelButton = $state<HTMLButtonElement>()
  let status = $state<HTMLElement>()

  const missing = $derived(clips.filter((clip) => !saved?.has(clip.id)))
  /** What is being saved: everything, or one book. */
  let wanted = $state.raw<Clip[]>([])
  const sizeOf = (some: Clip[]) => t`(${megabytes(some.reduce((sum, clip) => sum + (clip.bytes ?? 0), 0))} MB)`
  const savedOf = (some: Clip[]) => some.filter((clip) => saved?.has(clip.id)).length

  onMount(() => {
    checkApp()
    dataKept().then((answer) => (kept = answer))
    void list()
    return () => saving?.abort()
  })

  function megabytes(bytes: number): string {
    const value = Math.max(bytes / 1e6, 0.1)
    return value.toFixed(value < 10 ? 1 : 0)
  }

  function clipCount(count: number): string {
    return count === 1 ? t('1 clip') : t`${count} clips`
  }

  async function checkApp() {
    const worker = navigator.serviceWorker
    if (!worker) return (app = 'unsupported')
    try {
      app = (await everythingSaved()) ? 'saved' : 'not-saved'
      // The first visit may still be saving the app.
      if (app === 'not-saved') worker.ready.then(everythingSaved).then((all) => (app = all ? 'saved' : 'not-saved'))
    } catch {
      app = 'unsupported'
    }
  }

  async function list() {
    try {
      const files = (await load?.()) ?? {}
      const order = [...texts.map(({ id }) => id), ...books.map(({ id }) => id)]
      const titleOf = (id: string) => findText(id)?.title ?? books.find((book) => book.id === id && !book.division)?.title ?? id
      works = Object.entries(files)
        .toSorted(([a], [b]) => order.indexOf(a) - order.indexOf(b))
        .map(([id, own]) => ({ id, title: titleOf(id), clips: own.map(([clip, bytes, sha256]) => ({ id: clip, src: `audio/${clip}.mp3`, bytes, sha256 })) }))
      await count()
    } catch {
      message = t('The list of audio could not be loaded. Check your connection and open this page again.')
    }
  }

  async function count() {
    saved = await savedClips(clips).catch(() => new Set<string>())
  }

  function explain({ saved, failed, stopped }: SaveResult): string {
    if (stopped === 'full')
      return t`Storage is full. ${clipCount(saved)} saved this time. Free some space on this device, then save the rest.`
    if (stopped === 'unsupported')
      return t('This browser did not allow saving. If this is a private window, open the app in a normal one.')
    if (stopped === 'aborted') return t('Stopped. The clips saved so far are kept.')
    if (failed.length)
      return t`${clipCount(failed.length)} could not be saved. Check your connection and save again. Only the missing clips are downloaded.`
    return wanted.length === clips.length ? t('Done. All audio is saved.') : t('Done. It is saved on this device.')
  }

  // The button that was pressed goes away, so keyboard focus is moved to what replaces it.
  async function moveFocus(target: () => HTMLElement | undefined) {
    await tick()
    if (!document.activeElement || document.activeElement === document.body) target()?.focus()
  }

  async function save(some = clips) {
    const controller = new AbortController()
    saving = controller
    wanted = some
    done = savedOf(some)
    message = ''
    moveFocus(() => cancelButton)
    // Not awaited: the download should not wait for an answer to the browser's prompt.
    keepData().then((answer) => (kept = answer))
    try {
      message = explain(await saveClips(some, (now) => (done = now), controller.signal))
      await removeStaleClips(clips)
    } catch {
      message ||= t('Audio could not be saved. Try again.')
    }
    await count()
    saving = undefined
    moveFocus(() => status)
  }

  async function remove() {
    if (!confirm(t('Remove all saved audio from this device? You need a connection to save it again.'))) return
    await removeClips()
    await count()
    message = saved?.size ? t('The audio could not be removed. Try again.') : t('Saved audio removed.')
    moveFocus(() => status)
  }

  async function removeOne({ title, clips: own }: { title: string; clips: Clip[] }) {
    if (!confirm(t`Remove the saved audio of ${title} from this device? You need a connection to save it again.`)) return
    await removeSome(own)
    await count()
    message = savedOf(own) ? t('The audio could not be removed. Try again.') : t('Saved audio removed.')
    moveFocus(() => status)
  }

  async function ask() {
    kept = await keepData()
    refused = kept !== 'kept'
  }
</script>

<section aria-labelledby="offline-title">
  <h2 id="offline-title">Offline use</h2>
  <p class="app" data-longest={notSaved}>
    <span>
      {#if app === 'saved'}
        The app and its text are saved on this device. They open without a connection.
      {:else if app === 'not-saved'}
        {notSaved}
      {:else if app === 'unsupported'}
        This browser cannot save the app. You need a connection to use it here.
      {:else}
        Checking what is saved…
      {/if}
    </span>
  </p>

  <h3>Audio</h3>
  {#if !load}
    <p>There is no audio yet.</p>
  {:else}
    {#if !saving}
      <!-- The line and the button keep their place while the clips are counted, so that nothing below them moves. -->
      <p class="app" data-longest={mostSaved}><span>{works && saved ? `${saved.size} of ${clipCount(clips.length)} saved on this device.` : 'Counting the saved clips…'}</span></p>
    {/if}
    {#if saving}
      <progress max={wanted.length} value={done} aria-label="Saving audio"></progress>
    {/if}
    <p role="status" tabindex="-1" bind:this={status}>
      {saving ? `Saving audio: ${done} of ${wanted.length}. Stay on this page.` : message}
    </p>
    {#if saving}
      <button type="button" bind:this={cancelButton} onclick={() => saving?.abort()}>Cancel</button>
    {:else}
      <div class="actions">
        {#if !works || missing.length}
          <button type="button" disabled={!saved} onclick={() => save()}>{saved?.size ? 'Save the rest' : 'Save all audio'}{works ? ` ${sizeOf(missing)}` : ''}</button>
        {/if}
        {#if saved?.size}
          <button type="button" onclick={remove}>Remove saved audio</button>
        {/if}
      </div>
    {/if}
    <details>
      <summary>Choose by book</summary>
      <ul>
        {#each works ?? [] as work (work.id)}
          {const here = $derived(savedOf(work.clips))}
          {const left = $derived(work.clips.filter((clip) => !saved?.has(clip.id)))}
          <li>
            <span><strong id="audio-{work.id}">{work.title}</strong> <small>{here} of {clipCount(work.clips.length)} saved</small></span>
            <span class="actions">
              {#if left.length}<button type="button" id="save-{work.id}" aria-labelledby="save-{work.id} audio-{work.id}" disabled={!saved || !!saving} onclick={() => save(work.clips)}>Save {sizeOf(left)}</button>{/if}
              {#if here}<button type="button" id="remove-{work.id}" aria-labelledby="remove-{work.id} audio-{work.id}" disabled={!!saving} onclick={() => removeOne(work)}>Remove</button>{/if}
            </span>
          </li>
        {/each}
      </ul>
    </details>
  {/if}

  <h3>Keeping your data</h3>
  <p role="status">
    {#if kept === 'kept'}
      The browser has agreed to keep what is saved here.
    {:else if kept === 'may-be-cleared' && refused}
      The browser did not agree this time. It may agree after you have used the app more or installed it.
    {:else if kept === 'may-be-cleared'}
      The browser has not promised to keep what is saved here. It may clear it when space runs low, and Safari may after a week without a visit.
    {:else if kept === 'unknown'}
      This browser does not say whether it will keep what is saved here.
    {/if}
  </p>
  {#if kept === 'may-be-cleared'}
    <button type="button" onclick={ask}>Ask the browser to keep it</button>
  {/if}
  <p class="note">On a phone, adding the app to your Home Screen makes this less likely. Open it from there once while connected, so that it can save its own copy.</p>
</section>

<style>
  h3 { font-size: 1.1rem; margin-top: 1.5rem; }
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
  summary { min-height: 44px; padding: 0.6rem 0; cursor: pointer; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; padding: 0.6rem 0; border-top: 1px solid var(--line); }
  li small { display: block; color: var(--muted); }
  button:disabled { opacity: 0.5; cursor: default; }
  button {
    min-height: 44px;
    padding: 0.5rem 1rem;
    background: var(--raised);
    border: 1px solid var(--muted);
    border-radius: 6px;
    cursor: pointer;
  }
  progress { display: block; width: 100%; max-width: 40rem; accent-color: var(--accent); }
  [role='status']:empty { margin: 0; }
  /* The longest answer is there from the start, unseen, so that what is below stays in place when the answer comes. */
  .app { display: grid; }
  .app span, .app::after { grid-area: 1 / 1; }
  .app::after { content: attr(data-longest); content: attr(data-longest) / ''; visibility: hidden; }
  .note { color: var(--muted); }
</style>
