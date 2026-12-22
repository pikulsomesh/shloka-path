<script lang="ts">
  import type { Name } from '../../content/types'

  let { name }: { name: Name } = $props()
</script>

<p><a href="#/japa/vsn-names-{name.verse}/{name.n}">Repeat it 108 times</a></p>

<style>
  a { line-height: 2.75rem; }
</style>
