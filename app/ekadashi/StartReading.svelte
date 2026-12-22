<script lang="ts">
  import { onArrival } from '../lib/local'
  import { findVerse } from '../lib/text'
  import { PLACE, savedPlace } from './saved'

  /** The button that opens the full reading, or goes on with one that was left. */
  let placeId = $state(savedPlace())
  $effect(() => onArrival([PLACE], () => (placeId = savedPlace())))
  const place = $derived(findVerse(placeId ?? '')?.verse)
</script>

<a class="filled" href="#/ekadashi/read">{place ? 'Continue' : 'Start'} the full reading{place?.section === 'names' ? ` from verse ${place.number}` : ''}</a>
