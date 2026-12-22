<script lang="ts">
  import { readings } from './about'
  import type { FestivalId } from './festivals'

  let { id }: { id: FestivalId } = $props()
</script>

<ul>
  {#each readings(id) as { label, href } (href)}<li><a class="go" {href}>{label}</a></li>{/each}
</ul>

<style>
  ul { list-style: none; margin: 0; padding: 0; }
</style>
