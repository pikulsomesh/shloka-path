<script lang="ts">
  import '../progress/buttons.css'
  import type { Text } from '../lib/text'

  let { text }: { text: Text } = $props()
</script>

<p><a class="progress-button" href="#/download/{text.id}">Download</a></p>
