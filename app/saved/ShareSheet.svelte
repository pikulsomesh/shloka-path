<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import { useScriptFont } from '../lib/script-fonts'
  import { settings } from '../lib/settings.svelte'
  import { load } from '../meanings/translations.svelte'
  import ForWhom from '../share/ForWhom.svelte'
  import { canShare, copy, hand } from '../share/hand'
  import Sheet from '../share/Sheet.svelte'
  import { drawPicture, toFile } from './picture'
  import { asText, findSubject, toShare } from './subject'
  import { t } from '../lib/labels'

  let { id, onclose }: { id: string; onclose: () => void } = $props()

  const subject = $derived(findSubject(id)!)
  let breaks = $state<'shown' | 'printed'>(settings.view === 'printed' ? 'printed' : 'shown')
  let meaning = $state<'with' | 'without'>('with')
  let reader = $state.raw({ language: settings.meanings, script: settings.script })
  const share = $derived(toShare(subject, { breaks: breaks === 'shown', meaning: meaning === 'with', ...reader }))

  $effect.pre(() => useScriptFont(reader.script))
  $effect(() => {
    const { language } = reader
    message = ''
    if (language === 'en') return
    void load(language).then((here) => {
      if (!here && reader.language === language) message = t('This language could not be downloaded, so the meanings are in English.')
    })
  })

  let picture = $state.raw<File>()
  let address = $state('')
  let message = $state('')

  // The file is made ahead of the tap, because phones only open their share sheet straight after one.
  $effect(() => {
    const [now, whom] = [share, reader]
    let old = false
    picture = undefined
    const canvas = document.createElement('canvas')
    drawPicture(canvas, now, whom)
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
  const canShareFiles = canShare && !!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })

  function savePicture() {
    const link = document.createElement('a')
    link.href = address
    link.download = picture!.name
    link.click()
    message = t`Saved to your downloads as ${picture!.name}.`
  }

  const tell = async (done: Promise<string>) => (message = await done)
</script>

<Sheet title={subject.name ? t('Share this name') : t('Share this verse')} {onclose} {message}>
  <div class="preview" aria-busy={!picture}>
    {#if address}<img src={address} class={{ old: !picture }} alt="{share.title}, as a picture" />{/if}
  </div>
  <div class="choices">
    <div><ForWhom bind:reader /></div>
    <Choice label="Word breaks" bind:value={breaks} options={[{ value: 'shown', label: 'Shown' }, { value: 'printed', label: 'As printed' }]} />
    <Choice label="Meaning" bind:value={meaning} options={[{ value: 'with', label: 'Included' }, { value: 'without', label: 'Left out' }]} />
  </div>
  <p class="quiet">The picture is made on this device. Your note is never included.</p>
  {#snippet buttons()}
    <button type="button" class="filled" disabled={!picture} onclick={() => (canShareFiles ? tell(hand({ files: [picture!] })) : savePicture())}>
      {canShareFiles ? 'Share picture' : 'Save picture'}
    </button>
    {#if canShare}<button type="button" class="chip" onclick={() => tell(hand({ text: asText(share) }))}>Share text</button>{/if}
    <button type="button" class="chip" onclick={() => tell(copy(asText(share)))}>Copy text</button>
    <button type="button" class="chip" onclick={() => tell(copy(share.link))}>Copy link</button>
  {/snippet}
</Sheet>

<style>
  .preview { display: grid; place-items: center; min-height: 14rem; }
  img { max-width: 100%; max-height: 48dvh; border: 1px solid var(--line); border-radius: 0.5rem; }
  .old { opacity: 0.5; }
  .choices { display: grid; gap: 1rem; margin-top: 1rem; justify-items: start; }
  .choices > div { width: 100%; }
  .quiet { color: var(--muted); font-size: 0.9rem; }
</style>
