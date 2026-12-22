<script lang="ts">
  import Account from './Account.svelte'
</script>

<section aria-labelledby="sync-heading">
  <h2 id="sync-heading">Sync between your devices</h2>
  <Account canDelete />
  <details>
    <summary>What syncs and what stays here</summary>
    <p>
      <strong>On all your devices:</strong> practice history, finished lessons, japa rounds, your reading vow and the reason you wrote
      for it, favourites, playlists, where you stopped reading and listening, your Ekadashi choices and the display settings.
    </p>
    <p>
      <strong>Only on this device:</strong> your notes, recordings, verses you pasted, unfinished japa rounds, saved audio, your
      birth star, the city you chose, playback speed and other playback choices, and answers from review mode.
    </p>
  </details>
</section>
