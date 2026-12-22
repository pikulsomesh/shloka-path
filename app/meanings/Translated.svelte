<script lang="ts">
  /** A text in any of the languages of the meanings, in letters that suit it. */
  let { text, lang }: { text: string; lang: string } = $props()
</script>

<span class="translated" {lang}>{text}</span>

<style>
  .translated:lang(hi) { font-family: var(--deva); }
  .translated:lang(or) { font-family: 'Noto Serif Oriya', 'Oriya Sangam MN', var(--ui); }
  .translated:lang(bn) { font-family: 'Tiro Bangla', 'Kohinoor Bangla', var(--ui); }
  .translated:lang(gu) { font-family: 'Noto Serif Gujarati', 'Kohinoor Gujarati', var(--ui); }
  .translated:lang(kn) { font-family: 'Tiro Kannada', 'Noto Serif Kannada', var(--ui); }
  .translated:lang(ml) { font-family: 'Gayathri', 'Malayalam Sangam MN', var(--ui); }
  .translated:lang(ta) { font-family: 'Tiro Tamil', 'Tamil Sangam MN', var(--ui); }
  .translated:lang(te) { font-family: 'Tiro Telugu', 'Kohinoor Telugu', var(--ui); }
</style>
