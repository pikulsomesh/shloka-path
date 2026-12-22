<script lang="ts">
  import type { Name } from '../../content/types'
  import KeepButtons from './KeepButtons.svelte'
  import { nameId } from './format'

  let { name }: { name: Name } = $props()
</script>

<KeepButtons id={nameId(name.n)} what="name" />
