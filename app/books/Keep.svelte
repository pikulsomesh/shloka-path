<script lang="ts">
  import '../progress/buttons.css'
  import { onMount } from 'svelte'
  import { removeBook, savedPart, saveBook } from './load'

  /** Keeps a whole book, or one division of it, for reading without a connection. */
  let { book, division, bytes, changes = $bindable() }: { book: string; division?: string; bytes: number; changes: number } = $props()

  let saved = $state<number>()
  let saving = $state(false)
  let message = $state('')
  const megabytes = $derived(Math.max(1, Math.round(bytes / 1e6)))

  const look = async () => {
    saved = await savedPart(book, division)
  }
  // Saving a part changes how much of the whole book is kept, and the other way round.
  $effect(() => {
    void changes
    void look()
  })
  /** On the first visit the app itself is still being saved, and nothing can be kept until that is done. */
  onMount(() => {
    navigator.serviceWorker?.addEventListener('controllerchange', look)
    return () => navigator.serviceWorker?.removeEventListener('controllerchange', look)
  })

  async function save() {
    saving = true
    message = ''
    try {
      await saveBook(book, (part) => (message = `Saving: ${Math.round(part * 100)}%`), division)
      await look()
      message = saved === 1 ? '' : 'Some of it could not be saved. The device may be short of space.'
    } catch {
      message = 'Saving stopped. Check your connection and try again. What was saved is kept.'
    }
    saving = false
    changes += 1
  }

  async function remove() {
    await removeBook(book, division)
    message = 'Removed from this device.'
    changes += 1
  }
</script>

{#if saved === undefined}
  {#if !division}<p>Chapters can be kept here once the app itself is saved on this device. That happens by itself on most devices, and takes a moment on the first visit.</p>{/if}
{:else if saved === 1}
  <p>{division ? 'This part is saved on this device.' : 'The whole book is saved on this device.'} <button type="button" class="progress-button" onclick={remove}>Remove it</button></p>
{:else}
  <p><button type="button" class="progress-button" onclick={save} disabled={saving}>{division ? 'Save this part' : 'Save the whole book'}</button> <span>About {megabytes} MB</span></p>
{/if}
<p role="status">{message}</p>

<style>
  span { color: var(--muted); }
  [role='status']:empty { margin: 0; }
</style>
