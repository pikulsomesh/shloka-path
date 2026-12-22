<script lang="ts">
  import type { Name } from '../../content/types'
  import { nameSource } from '../meanings/sources'
  import KeepButtons from './KeepButtons.svelte'
  import { nameId } from './format'

  let { name }: { name: Name } = $props()
  const source = $derived(nameSource(name))
</script>

<KeepButtons id={nameId(source.kind === 'names' ? source.text : 'vsn', name.n)} what="name" />
