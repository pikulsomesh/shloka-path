<script lang="ts">
  let {}: { rest: string[] } = $props()
</script>

<div class="prose">
<h1>About Shloka Path</h1>
<p>
  Shloka Path helps you read, hear and learn sacred verses. It began with the Viṣṇu Sahasranāma, which many people recite on
  Ekadashi, and now holds a whole library.
</p>
<p>
  Long Sanskrit words are split into short pieces, so that you can say them one after another. Every verse can be shown in the
  letters you read best.
</p>
<p><a class="go" href="#/help/features">What you can do here</a></p>

<h2>How it is made</h2>
<p>
  The texts come from open libraries and old printed books. The word breaks and most of the meanings were prepared for this app, and
  the chanting is made with a computer voice called Vāgdhenu. Credits names every source, and who did what.
</p>
<p><a class="go" href="#/credits">Sources and credits</a></p>

<h2>Free and private</h2>
<p>
  The app is free, with no advertisements and no tracking. After the first visit it opens without a connection. What you do in it
  stays on your device, unless you sign in to use it on several devices.
</p>
<p>If something looks wrong, tap the word and choose “Report a mistake”.</p>
<p class="build">Version <code data-testid="commit">{__COMMIT__}</code></p>
</div>

<style>
  .build { margin-top: 2rem; color: var(--muted); }
</style>
