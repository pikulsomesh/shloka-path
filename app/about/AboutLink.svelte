<script lang="ts">
  import type { Text } from '../lib/text'
  import { hasAbout } from './about'

  let { text }: { text: Text } = $props()
</script>

{#if hasAbout(text.id)}<p><a class="go" href="#/about/{text.id}">The story behind this text</a></p>{/if}
