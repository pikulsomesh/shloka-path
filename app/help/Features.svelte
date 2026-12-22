<script lang="ts">
  import { linksOn } from '../lib/plugins'

  /** Most lines come from the features themselves, so that a new one appears here without a change. */
  const parts = [
    {
      title: 'Read', href: '#/read', about: 'One verse on each page with its meaning, or as many as your screen holds. Tap a word for its parts. “Aa” changes the page, and “All verses” finds a verse.',
      more: [
        ...linksOn('read'),
        { label: 'Stories behind the names', about: 'What the hymn refers to, told in short', href: '#/stories' },
        { label: 'Your own verses', about: 'Paste a verse and read it in easy pieces.', href: '#/my-verses' },
        { label: 'Print or save as PDF', about: 'Any text, in your script, with or without its meanings.', href: '#/print' },
      ],
    },
    {
      title: 'Listen', href: '#/listen', about: 'Play a whole text, one part of it, or a list of your own.',
      more: [
        { label: 'Drive mode', about: 'Large buttons and no menu, for the car', href: '#/drive' },
        { label: 'A voice you know', about: 'Record a verse yourself, or bring in a recording, and hear it in Listen.', href: '#/voice' },
      ],
    },
    {
      title: 'Practise', href: '#/practise', about: 'Four steps for each verse. Difficult words come back for review.',
      more: [...linksOn('practise'), { label: 'The names, one by one', about: 'Say each of the thousand names as an offering, at your own pace.', href: '#/offering' }],
    },
    { title: 'Ekadashi', href: '#/ekadashi', about: 'The next dates for your city, and the whole text on one page.', more: linksOn('ekadashi') },
    { title: 'Settings', href: '#/settings', about: 'Language, script, size of the verses, light or dark, and sync between your devices.', more: [] },
  ]
</script>

{#each parts as { title, href, about, more } (href)}
  <h3><a {href}>{title}</a></h3>
  <p>{about}</p>
  {#if more.length > 0}
    <ul>
      {#each more as { label, about, href } (href)}
        <li><a {href}>{label}</a> <span>{about}</span></li>
      {/each}
    </ul>
  {/if}
{/each}

<style>
  h3 { margin: 1rem 0 0; font-size: 1.15rem; line-height: 2.75rem; }
  p { margin: 0; }
  ul { max-width: 40rem; margin: 0.25rem 0 0; padding: 0; list-style: none; }
  li { padding: 0.15rem 0 0.4rem; }
  li a { display: block; line-height: 2.25rem; }
  h3 a { display: inline-block; }
  span { display: block; color: var(--muted); }
</style>
