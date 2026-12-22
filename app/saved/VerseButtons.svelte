<script lang="ts">
  import type { Verse } from '../../content/types'
  import KeepButtons from './KeepButtons.svelte'

  let { verse }: { verse: Verse } = $props()
</script>

<KeepButtons id={verse.id} what="verse" />
