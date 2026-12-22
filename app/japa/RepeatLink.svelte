<script lang="ts">
  import type { Name } from '../../content/types'
  import { names } from '../lib/text'

  let { name }: { name: Name } = $props()
</script>

<!-- The address is that of a name of Viṣṇu. Other texts have names too. -->
{#if names[name.n - 1] === name}<p><a href="#/japa/vsn-names-{name.verse}/{name.n}">Repeat it 108 times</a></p>{/if}

<style>
  a { line-height: 2.75rem; }
</style>
