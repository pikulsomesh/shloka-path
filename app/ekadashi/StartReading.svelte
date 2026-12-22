<script lang="ts">
  import '../progress/buttons.css'
  import { onArrival } from '../lib/local'
  import { findVerse } from '../lib/text'
  import { PLACE, savedPlace } from './saved'

  /** The button that opens the full reading, or goes on with one that was left. Outlined where another button matters more. */
  let { outlined = false }: { outlined?: boolean } = $props()
  let placeId = $state(savedPlace())
  $effect(() => onArrival([PLACE], () => (placeId = savedPlace())))
  const place = $derived(findVerse(placeId ?? '')?.verse)
</script>

<a class={outlined ? 'progress-button' : 'filled'} href="#/ekadashi/read">{place?.section === 'names' ? `Continue the full reading from verse ${place.number}` : place ? 'Continue the full reading' : 'Start the full reading'}</a>
