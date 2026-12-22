<script lang="ts" module>
  import type { Copy, Work } from './copy'

  export interface Order {
    copy: Copy
    /** The size of the verses in points, and the page. For the PDF only. */
    letters: number
    paper: 'a4' | 'letter' | 'a5'
  }
</script>

<script lang="ts">
  import '../progress/buttons.css'
  import { onDestroy, untrack } from 'svelte'
  import { install } from '../help/install.svelte'
  import { t } from '../lib/labels'
  import { settings } from '../lib/settings.svelte'
  import { fileName } from './lines'

  interface Props {
    /** Gathers what goes into the file. It is asked for only when a button is pressed. */
    order: () => Promise<Order>
    /** Everything that changes the file. A finished file is put away when this changes. */
    choices: string
  }
  let { order, choices }: Props = $props()

  type Kind = 'pdf' | 'epub'
  let making = $state<Kind>()
  let part = $state(0)
  let message = $state('')
  let made = $state.raw<{ file: File; url: string }>()
  let work: AbortController | undefined

  // An iPhone or iPad keeps a file only through its share sheet, which opens only straight after a tap.
  const isApple = ['iphone', 'ipad'].includes(install.device.system)
  const canShare = (file: File) => isApple && !!navigator.canShare?.({ files: [file] })

  function putAway() {
    work?.abort()
    work = undefined
    making = undefined
    message = ''
    if (made) URL.revokeObjectURL(made.url)
    made = undefined
  }
  $effect.pre(() => {
    void choices
    untrack(putAway)
  })
  onDestroy(putAway)

  async function make(kind: Kind) {
    putAway()
    const mine = (work = new AbortController())
    making = kind
    part = 0
    const how: Work = { signal: mine.signal, progress: (done) => { if (work === mine) part = done } }
    try {
      const { copy, letters, paper } = await order()
      const { script } = settings
      const blob = kind === 'pdf' ? await (await import('./pdf')).makePdf(copy, { letters, paper }, how) : await (await import('./epub')).makeEpub(copy, how)
      if (work !== mine) return
      const file = new File([blob], fileName(copy, script, kind), { type: blob.type })
      made = { file, url: URL.createObjectURL(file) }
      if (canShare(file)) message = t`${file.name} is ready.`
      else save()
    } catch (error) {
      if (work !== mine) return
      console.error(error)
      message = navigator.onLine === false ? t('A part of the file is not saved on this device yet. Connect to the internet and try again.') : t('The file could not be made. Try again.')
    }
    making = undefined
  }

  function save() {
    const link = document.createElement('a')
    link.href = made!.url
    link.download = made!.file.name
    link.click()
    message = t`Saved to your downloads as ${made!.file.name}.`
  }

  async function share() {
    try {
      await navigator.share({ files: [made!.file] })
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) save()
    }
  }

  const size = (bytes: number) => (bytes < 1e6 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`)
</script>

<div class="buttons">
  <button class="filled" type="button" disabled={!!making} onclick={() => make('pdf')}>Download PDF</button>
  <button class="progress-button" type="button" disabled={!!making} onclick={() => make('epub')}>Download e-book (EPUB)</button>
</div>
{#if making}
  <div class="making">
    <label>Making the file <progress value={part}></progress></label>
    <button class="plain" type="button" onclick={putAway}>Cancel</button>
  </div>
{/if}
<p role="status">{message}</p>
{#if made}
  <p class="again">
    {#if canShare(made.file)}
      <button class="filled" type="button" onclick={share}>Save or share the file</button>
    {:else}
      <a href={made.url} download={made.file.name}>Save it again</a>
    {/if}
    <span>{size(made.file.size)}</span>
  </p>
{/if}
<p class="quiet">A PDF looks the same everywhere and is best for printing. An e-book lets you change the size of the letters in a reading app, such as Apple Books or Google Play Books. The letters of your script are inside both.</p>

<style>
  .buttons { display: flex; flex-wrap: wrap; gap: 0.75rem; }
  .filled:disabled { opacity: 0.6; cursor: default; }
  .making { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; margin-top: 0.5rem; }
  .making label { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.75rem; }
  progress { width: 10rem; accent-color: var(--accent); }
  .plain { min-height: 2.75rem; padding: 0; border: 0; background: none; color: var(--accent); text-decoration: underline; cursor: pointer; }
  p:empty { display: none; }
  .again { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.75rem; }
  .again a { line-height: 2.75rem; }
  .again span, .quiet { color: var(--muted); }
</style>
