<script lang="ts">
  import '../progress/buttons.css'
  import { t } from '../lib/labels'
  import { onArrival } from '../lib/local'
  import { findVerse } from '../lib/text'
  import { PLACE, savedPlace } from './saved'

  /** The button that opens the full reading, or goes on with one that was left. Outlined where another button matters more. */
  let { outlined = false }: { outlined?: boolean } = $props()
  let placeId = $state(savedPlace())
  $effect(() => onArrival([PLACE], () => (placeId = savedPlace())))
  const place = $derived(findVerse(placeId ?? '')?.verse)
  const label = $derived(
    !place ? t('Start the full reading')
    : place.section === 'names' ? t`Continue the full reading from verse ${place.number}`
    : t('Continue the full reading'),
  )
</script>

<a class={outlined ? 'progress-button' : 'filled'} href="#/ekadashi/read">{label}</a>
