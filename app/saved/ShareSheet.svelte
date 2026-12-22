<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import { isLoaded, loadFailed } from '../meanings/translations.svelte'
  import { drawPicture, toFile } from './picture'
  import { asText, findSubject, toShare } from './subject'
  import { t } from '../lib/labels'

  let { id, onclose }: { id: string; onclose: () => void } = $props()

  const subject = $derived(findSubject(id)!)
  let breaks = $state<'shown' | 'printed'>(settings.view === 'printed' ? 'printed' : 'shown')
  let meaning = $state<'with' | 'without'>('with')
  /** The meanings in a language just chosen are still on their way. A picture made now would have them in English. */
  const early = $derived(meaning === 'with' && settings.meanings !== 'en' && !isLoaded() && !loadFailed())
  const share = $derived(toShare(subject, { breaks: breaks === 'shown', meaning: meaning === 'with', script: settings.script }))

  let picture = $state.raw<File>()
  let address = $state('')
  let message = $state('')

  // The file is made ahead of the tap, because phones only open their share sheet straight after one.
  $effect(() => {
    void [settings.script, settings.longMarks, settings.meanings]
    const now = share
    let old = false
    picture = undefined
    if (early) return
    const canvas = document.createElement('canvas')
    drawPicture(canvas, now)
      .then(() => toFile(canvas, `${id.replaceAll('/', '-')}.png`))
      .then((file) => {
        if (old) return
        if (address) URL.revokeObjectURL(address)
        address = URL.createObjectURL(file)
        picture = file
      })
      .catch(() => { if (!old) message = t('The picture could not be made. You can still share the text.') })
    return () => { old = true }
  })
  $effect(() => () => { if (address) URL.revokeObjectURL(address) })

  /** Only phones and some computers can hand a picture to another app. Elsewhere it is saved as a file. */
  const canShare = typeof navigator.share === 'function'
  const canShareFiles = canShare && !!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })

  async function hand(data: ShareData) {
    message = ''
    try {
      await navigator.share(data)
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) message = t('It could not be shared. Try again.')
    }
  }

  function savePicture() {
    const link = document.createElement('a')
    link.href = address
    link.download = picture!.name
    link.click()
    message = t`Saved to your downloads as ${picture!.name}.`
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(asText(share))
      message = t('Copied.')
    } catch {
      message = t('This browser did not let the app copy.')
    }
  }

  function open(dialog: HTMLDialogElement) {
    dialog.showModal()
    dialog.focus()
  }
</script>

<dialog
  {@attach open}
  {onclose}
  tabindex="-1"
  onclick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
  aria-labelledby="share-title"
>
  <div class="body">
    <header>
      <h2 id="share-title">Share {subject.name ? 'this name' : 'this verse'}</h2>
      <ScriptButton />
    </header>
    <div class="preview" aria-busy={!picture}>
      {#if address}<img src={address} class={{ old: !picture }} alt="{share.title}, as a picture" />{/if}
    </div>
    <div class="choices">
      <Choice label="Word breaks" bind:value={breaks} options={[{ value: 'shown', label: 'Shown' }, { value: 'printed', label: 'As printed' }]} />
      <Choice label="Meaning" bind:value={meaning} options={[{ value: 'with', label: 'Included' }, { value: 'without', label: 'Left out' }]} />
    </div>
    <p class="quiet">The picture is made on this device. Your note is never included.</p>
    <footer>
      <button type="button" class="filled" disabled={!picture} onclick={() => (canShareFiles ? hand({ files: [picture!] }) : savePicture())}>
        {canShareFiles ? 'Share picture' : 'Save picture'}
      </button>
      {#if canShare}<button type="button" class="chip" onclick={() => hand({ text: asText(share) })}>Share text</button>{/if}
      <button type="button" class="chip" onclick={copy}>Copy text</button>
      <button type="button" class="chip" onclick={(event) => event.currentTarget.closest('dialog')?.close()}>Close</button>
      <p role="status">{message}</p>
    </footer>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 34rem;
    max-height: 90dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1rem 1rem 0 0;
    background: var(--raised);
    color: var(--ink);
    overflow: auto;
    outline: none;
    overscroll-behavior: contain;
    scroll-padding-bottom: 8rem; /* the buttons that stay in sight */
  }
  dialog::backdrop { background: rgb(24 14 8 / 0.55); }
  @media (min-width: 48rem) {
    dialog { margin: auto; border-radius: 1rem; }
  }
  .body { padding: 1.25rem 1.25rem 0; }
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; }
  h2 { margin: 0; }
  .preview { display: grid; place-items: center; min-height: 14rem; }
  img { max-width: 100%; max-height: 48dvh; border: 1px solid var(--line); border-radius: 0.5rem; }
  .old { opacity: 0.5; }
  .choices { display: grid; gap: 1rem; margin-top: 1rem; justify-items: start; }
  .quiet { color: var(--muted); font-size: 0.9rem; }
  footer {
    position: sticky;
    bottom: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin: 1rem -1.25rem 0;
    padding: 0.6rem 1.25rem max(0.6rem, env(safe-area-inset-bottom));
    background: var(--raised);
    border-top: 1px solid var(--line);
  }
  footer p { flex-basis: 100%; margin: 0; color: var(--muted); }
  footer p:empty { display: none; }
  .filled:disabled { opacity: 0.6; cursor: default; }
</style>
