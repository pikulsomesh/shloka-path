<script lang="ts">
  import LanguageTag from '../lib/LanguageTag.svelte'
  import { books } from './list'
  import { sayName } from './words'
</script>

<h2 id="long-books">Long books</h2>
<ul aria-labelledby="long-books">
  {#each books as { title, href, chapters, language } (href)}
    <li class="opens">
      <a {href}>{sayName(title)}</a>
      <LanguageTag {language} />
      {#if chapters > 1}<span>{chapters} chapters</span>{/if}
    </li>
  {/each}
</ul>

<style>
  h2 { margin: 0; padding-top: 0.25rem; color: var(--muted); font: 600 0.9rem/1.8 var(--ui); }
  ul { list-style: none; max-width: 40rem; margin: 0 0 0.75rem; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.75rem; }
  a { padding: 0.6rem 0; line-height: 1.55; }
  span { margin-left: auto; color: var(--muted); font-size: 0.9rem; }
</style>
