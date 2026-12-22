<script lang="ts">
  import '../progress/buttons.css'
  import MyBooks from '../library/MyBooks.svelte'
  import { describeRange } from './catalog'
  import Controls from './Controls.svelte'
  import Listen from './Listen.svelte'
  import { heardTexts, playerSession } from './session.svelte'
  import { catalog } from './source'
  import { deviceVoice } from '../device-voice/device-voice.svelte'

  /** Nothing for the first page, "now" for the player as it was left, "text" and the id of a text, or a verse id. */
  let { rest }: { rest: string[] } = $props()

  const session = playerSession()
  const { player } = session

  const begin = () => (session.playable.length ? session.start() : session.playWhole(heardTexts()[0]?.id))
  const title = $derived(session.playable.length ? session.title : (heardTexts()[0]?.title ?? ''))
  const from = $derived(session.place > 0 ? session.playable[session.place]?.verse : undefined)
</script>

{#if rest.length > 0}
  <Listen {rest} />
{:else}
  <h1>Listen</h1>
  {#if player.active && player.item}
    <p>{describeRange(player.item.verse, player.item.verse)}. <a class="go" href={player.item.verse.page ?? '#/listen/now'}>Show the words</a></p>
    <Controls {player} onstart={begin} />
  {:else if heardTexts().length > 0}
    <p><a class="progress-button main" href="#/listen/now" onclick={begin}>{from ? `Continue: ${title}, ${from.label}` : `Play: ${title}`}</a></p>
    <p><a class="go" href="#/listen/now">Choose verses, speed and pauses</a></p>
  {/if}
  {#if catalog.placeholder}<p>The chanting has not been made yet. You will hear soft test tones, one for each syllable.</p>{/if}
  <MyBooks mode="listen" />
{/if}
