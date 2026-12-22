<script lang="ts" module>
  import { findText, findVerse, nameOf, texts, verseTitle } from '../lib/text'
  import { fetchAll } from '../lib/chapters'
  import { menuLanguage } from '../lib/language.svelte'
  import { sourceOf, verseSource, type Source } from '../meanings/sources'
  import { translate, translationsOf } from '../meanings/translations.svelte'
  import { wordsHere } from '../lib/late-words'
  import { settings, show } from '../lib/settings.svelte'
  import { buildPlaces, type PlaceIndex } from './find'
  import { lastPlace } from './place'
  import { loadLibrary, placesToFind, type Library } from './places'
  import { buildIndex, type SearchIndex } from './search'

  /** The chapters that are fetched when needed are all here, or some could not be fetched. */
  let whole = $state(false)

  let saved: { index: SearchIndex; made: unknown[] } | undefined
  let savedPlaces: { index: PlaceIndex; made: unknown[] } | undefined

  let library = $state.raw<Library>()
  let loading = $state(false)

  /** The stories and themes are fetched when somebody first turns to the search. If that fails, the next time tries again. */
  async function fetchLibrary() {
    if (library || loading) return
    loading = true
    try {
      library = await loadLibrary()
    } catch {
      // Everything else can still be found.
    } finally {
      loading = false
    }
  }

  function everyPlace(): PlaceIndex {
    const made = [menuLanguage(), library]
    if (!savedPlaces || made.some((each, i) => each !== savedPlaces!.made[i])) savedPlaces = { index: buildPlaces(placesToFind(library)), made }
    return savedPlaces.index
  }

  /** Built the first time somebody searches, and again after a change of language or when the last words arrive. */
  function everything(): SearchIndex {
    const made = [whole, menuLanguage(), wordsHere(), settings.meanings, translationsOf(settings.meanings)]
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

  /** The text on the page: #/read/<verse id> or #/read/text/<text id>. On the shelf, the text that was open last. */
  const reading = (): string => {
    const [, , verse, text] = location.hash.split('/')
    return (findText(text) ?? findVerse(verse ?? '')?.text ?? findVerse(lastPlace()?.id ?? '')?.text ?? texts[0]!).id
  }
</script>

<script lang="ts">
  import { takeAsked } from './ask'
  import { untrack } from 'svelte'
  import { find, type Found, type PlaceHit } from './find'
  import { search, type Hit } from './search'
  import { t } from '../lib/labels'

  interface Props {
    label?: string
    /** Where a verse or a name leads. With it, only those are found. Without it, everything in the app is, and they lead to Read. */
    address?: (hit: Hit) => string
  }
  let { address, label = address ? t('Find a verse, name or meaning') : t('Find a text, verse, story or page') }: Props = $props()

  let query = $state(takeAsked())
  const typed = $derived(query.trim())
  const found = $derived.by((): { hits: Found[]; total: number } => {
    if (!typed) return { hits: [], total: 0 }
    return address ? search(everything(), typed, 40, reading()) : find(everything(), everyPlace(), typed, 40, reading())
  })

  $effect(() => {
    // Only typing asks for it. Otherwise a failure would ask again at once, without end.
    if (typed && !address) untrack(() => void fetchLibrary())
  })
  $effect(() => {
    if (!typed || whole) return
    const rest = fetchAll()
    if (rest) rest.then(() => (whole = true), () => {}) // Without a connection it finds what is here.
    else whole = true
  })

  const message = $derived.by(() => {
    if (!typed) return ''
    if (found.total > found.hits.length) return t`${found.total} found. These are the closest ${found.hits.length}.`
    if (found.total > 0) return t`${found.total} found`
    if (loading) return ''
    return typed.length < 2 ? t('Type at least two letters, or a number.') : t('Nothing found. Try the start of the word, or an English word from its meaning.')
  })

  function goesTo(hit: Found): string {
    if (hit.kind === 'place') return hit.place.href
    return address ? address(hit) : `#/read/${hit.verse}${hit.kind === 'name' ? `/${hit.name}` : ''}`
  }

  /** Closes the list, and goes to the verse even when it is already the page's address. */
  function open(hit: Found) {
    query = ''
    if (location.hash === goesTo(hit)) {
      // Forget the place that the reader saved here, or it would stay there.
      history.replaceState(null, '')
      dispatchEvent(new HashChangeEvent('hashchange'))
    } else location.hash = goesTo(hit)
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (found.hits[0]) open(found.hits[0])
  }

  function follow(event: MouseEvent, hit: Found) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    open(hit)
  }
</script>

{#snippet place({ place, quote }: PlaceHit)}
  <span class="title" lang={place.english ? 'en' : undefined}>{place.titles[0]}</span>
  {#if quote}<span lang="en">{quote}</span>{:else if place.about}<span lang={place.english ? 'en' : undefined}>{place.about}</span>{/if}
  <span class="place">{place.kind}</span>
{/snippet}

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
      onfocus={() => address || fetchLibrary()}
      enterkeyhint="go"
    />
  </form>
  <p class="count" role="status">{message}</p>
  {#if found.hits.length > 0}
    <ul>
      {#each found.hits as hit, i (i)}
        <li>
          <a class="opens" href={goesTo(hit)} onclick={(event) => follow(event, hit)}>
            {#if hit.kind === 'place'}
              {@render place(hit)}
            {:else}
              <span class="sanskrit" lang="sa">{show(hit.kind === 'name' ? hit.form : hit.line)}</span>
              {#if hit.kind === 'name' && hit.meaning}<span lang={hit.translated ? settings.meanings : 'en'}>{hit.translated ?? hit.meaning}</span>{/if}
              <span class="place">{hit.kind === 'name' ? `Name ${hit.name} · ` : ''}{hit.title}</span>
            {/if}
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
  a { display: grid; gap: 0.1rem; padding: 0.7rem 0; color: var(--ink); }
  .sanskrit { font: 1.35rem/1.5 var(--script); overflow-wrap: anywhere; }
  .title { font: 700 1.1rem/1.5 var(--verse); overflow-wrap: anywhere; }
  .place { font-size: 0.9rem; }
  @media (hover: hover) {
    a:hover { background: var(--accent-wash); }
  }
</style>
