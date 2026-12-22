<script lang="ts" module>
  import { findText, findVerse, nameOf, texts, verseTitle } from '../lib/text'
  import { fetchAll } from '../lib/chapters'
  import { menuLanguage } from '../lib/language.svelte'
  import { sourceOf, verseSource, type Source } from '../meanings/sources'
  import { translate, translationsOf } from '../meanings/translations.svelte'
  import { settings, show } from '../lib/settings.svelte'
  import { buildIndex, type SearchIndex } from './search'

  /** The chapters that are fetched when needed are all here, or some could not be fetched. */
  let whole = $state(false)

  let saved: { index: SearchIndex; made: unknown[] } | undefined

  /** Built the first time somebody searches, and again after a change of language. */
  function everything(): SearchIndex {
    const made = [whole, menuLanguage(), settings.meanings, translationsOf(settings.meanings)]
    if (!saved || made.some((each, i) => each !== saved!.made[i])) saved = { index: build(), made }
    return saved.index
  }

  const translated = (source: Source, english: string | undefined) => (english ? translate(source, english) : undefined)

  const build = () =>
    buildIndex(
      texts.flatMap((text) =>
        text.sections.flatMap((section) =>
          section.verses.map((verse) => ({
            id: verse.id,
            text: text.id,
            title: [text.title, section.id !== 'names' && section.title !== text.title && verse.number ? section.title : '', verseTitle(verse, section)].filter(Boolean).join(' · '),
            number: verse.number,
            meaning: verse.meaning,
            translated: translated(verseSource(verse), verse.meaning),
            lines: verse.lines.map((line) => ({
              printed: line.printed,
              words: line.words.map((word) => {
                const meaning = nameOf(word)?.meaning ?? word.meaning
                return { name: word.name, form: word.form, meaning, ...(word.name && { translated: translated(sourceOf(word), meaning) }) }
              }),
            })),
          })),
        ),
      ),
    )

  /** The text on the page. Its address is #/read/<verse id> or #/read/text/<text id>. */
  const reading = (): string => {
    const [, , verse, text] = location.hash.split('/')
    return (findVerse(verse ?? '')?.text ?? findText(text) ?? texts[0]!).id
  }
</script>

<script lang="ts">
  import { search, type Hit } from './search'
  import { t } from '../lib/labels'

  interface Props {
    label?: string
    /** Where a result leads. Without it, to its place in Read. */
    address?: (hit: Hit) => string
  }
  let { label = t('Find a verse, name or meaning'), address = inRead }: Props = $props()

  let query = $state('')
  const typed = $derived(query.trim())
  $effect(() => {
    if (!typed || whole) return
    const rest = fetchAll()
    if (rest) rest.then(() => (whole = true), () => {}) // Without a connection it finds what is here.
    else whole = true
  })
  const found = $derived(typed ? search(everything(), typed, 40, reading()) : { hits: [], total: 0 })

  const message = $derived.by(() => {
    if (!typed) return ''
    if (found.total > found.hits.length) return t`${found.total} found. These are the closest ${found.hits.length}.`
    if (found.total > 0) return t`${found.total} found`
    return typed.length < 2 ? t('Type at least two letters, or a number.') : t('Nothing found. Try the start of the word, or an English word from its meaning.')
  })

  function inRead(hit: Hit): string {
    return `#/read/${hit.verse}${hit.kind === 'name' ? `/${hit.name}` : ''}`
  }

  /** Closes the list, and goes to the verse even when it is already the page's address. */
  function open(hit: Hit) {
    query = ''
    if (location.hash === address(hit)) {
      // Forget the place that the reader saved here, or it would stay there.
      history.replaceState(null, '')
      dispatchEvent(new HashChangeEvent('hashchange'))
    } else location.hash = address(hit)
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (found.hits[0]) open(found.hits[0])
  }

  function follow(event: MouseEvent, hit: Hit) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    open(hit)
  }
</script>

<search data-script={settings.script}>
  <form onsubmit={submit}>
    <label for="find">{label}</label>
    <input
      id="find"
      type="search"
      bind:value={query}
      placeholder="43, vishnu, विष्णु, lotus"
      autocomplete="off"
      autocapitalize="none"
      spellcheck="false"
      enterkeyhint="go"
    />
  </form>
  <p class="count" role="status">{message}</p>
  {#if found.hits.length > 0}
    <ul>
      {#each found.hits as hit, i (i)}
        <li>
          <a href={address(hit)} onclick={(event) => follow(event, hit)}>
            <span class="sanskrit" lang="sa">{show(hit.kind === 'name' ? hit.form : hit.line)}</span>
            {#if hit.kind === 'name' && hit.meaning}<span lang={hit.translated ? settings.meanings : 'en'}>{hit.translated ?? hit.meaning}</span>{/if}
            <span class="place">{hit.kind === 'name' ? `Name ${hit.name} · ` : ''}{hit.title}</span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</search>

<style>
  search { display: block; margin: 1.25rem 0; }
  label { display: block; margin-bottom: 0.4rem; }
  input {
    width: 100%;
    max-width: 40rem;
    min-height: 3rem;
    padding: 0.4rem 0.9rem;
    font: 1.2rem/1.5 var(--verse), var(--deva);
    color: var(--ink);
    background: var(--raised);
    border: 1px solid var(--muted);
    border-radius: 0.6rem;
  }
  input::placeholder { color: var(--muted); opacity: 1; }
  .count, .place { color: var(--muted); }
  .count:empty { display: none; }
  ul { list-style: none; margin: 0.5rem 0 2rem; padding: 0; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  a { display: grid; gap: 0.1rem; padding: 0.7rem 0; color: var(--ink); text-decoration: none; }
  .sanskrit { font: 1.35rem/1.5 var(--script); overflow-wrap: anywhere; }
  .place { font-size: 0.9rem; }
  @media (hover: hover) {
    a:hover { background: var(--accent-wash); }
  }
</style>
