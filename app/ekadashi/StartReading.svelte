<script lang="ts">
  import { t } from '../lib/labels'
  import { onArrival } from '../lib/local'
  import { findVerse } from '../lib/text'
  import { PLACE, savedPlace } from './saved'

  /** The button that opens the full reading, or goes on with one that was left. */
  let placeId = $state(savedPlace())
  $effect(() => onArrival([PLACE], () => (placeId = savedPlace())))
  const place = $derived(findVerse(placeId ?? '')?.verse)
</script>

<a class="filled" href="#/ekadashi/read">{#if place}{t('Continue the full reading{1}', place.section === 'names' ? t(' from verse {1}', place.number) : '')}{:else}Start the full reading{/if}</a>
