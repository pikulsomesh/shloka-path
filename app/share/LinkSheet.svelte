<script lang="ts">
  import { linkTo } from '../lib/preset'
  import { useScriptFont } from '../lib/script-fonts'
  import { scripts } from '../lib/scripts'
  import { settings, showIn } from '../lib/settings.svelte'
  import { texts } from '../lib/text'
  import ForWhom from './ForWhom.svelte'
  import { canShare, copy, hand } from './hand'
  import Sheet from './Sheet.svelte'

  interface Props {
    /** The title of the panel. */
    heading: string
    /** What is shared, as it stands in the message: the name of the app, or of a book. */
    name: string
    /** The page it opens, such as "#/read/vsn-names-7". */
    hash: string
    onclose: () => void
  }
  let { heading, name, hash, onclose }: Props = $props()

  let reader = $state.raw({ language: settings.meanings, script: settings.script })
  let message = $state('')
  const link = $derived(linkTo(hash, reader))
  const sample = texts[0]!.verses.find(({ id }) => id === 'vsn-names-1')!.lines[0]!.printed
  $effect.pre(() => useScriptFont(reader.script))
  $effect(() => {
    void link
    message = ''
  })
</script>

<Sheet title={heading} {onclose} {message}>
  <ForWhom bind:reader />
  <p class="sample" data-script={reader.script} lang={scripts[reader.script].lang}>{showIn(reader.script, sample)}</p>
  <input readonly aria-label="Link" value={link} onfocus={(event) => event.currentTarget.select()} />
  {#snippet buttons()}
    {#if canShare}<button type="button" class="filled" onclick={async () => (message = await hand({ text: name, url: link }))}>Share link</button>{/if}
    <button type="button" class={canShare ? 'chip' : 'filled'} onclick={async () => (message = await copy(link))}>Copy link</button>
  {/snippet}
</Sheet>

<style>
  .sample { margin: 1rem 0; padding: 0.75rem 1rem; border-radius: 0.75rem; background: var(--accent-wash); font: 1.3rem/1.6 var(--script); }
  input { width: 100%; min-height: 2.75rem; padding: 0.5rem 0.75rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--muted); font: 0.9rem var(--ui); text-overflow: ellipsis; }
</style>
