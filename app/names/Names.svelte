<script lang="ts">
  import { tick } from 'svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { show } from '../lib/settings.svelte'
  import { names as vishnu, namesOf } from '../lib/text'
  import { nameSource, type Piece } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import Commentaries from './Commentaries.svelte'
  import NameRow from './NameRow.svelte'
  import Questions from './Questions.svelte'
  import Repeat from './Repeat.svelte'
  import { hasThemes, loadThemes, numbersIn, repeated, themesPage, withoutTheme, type ThemeFile } from './themes'
  import { t } from '../lib/labels'

  /** Nothing, a theme, "repeats" (with the number of a name to open at), "others", "commentaries" or "questions". The id of another text may stand before it. */
  let { rest }: { rest: string[] } = $props()

  const same = repeated(vishnu)
  const textId = $derived(rest[0] && hasThemes(rest[0]) ? rest[0] : 'vsn')
  const names = $derived(namesOf(textId))
  const page = $derived((textId === rest[0] ? rest[1] : rest[0]) ?? '')
  // labels
  const titles: Record<string, string> = {
    repeats: 'Names that repeat', others: 'Names without a theme', commentaries: 'Two commentaries, side by side',
    questions: 'Five gentle questions',
  }

  let file = $state.raw<ThemeFile | null>(null)
  let failed = $state(false)
  const theme = $derived(file?.themes.find(({ id }) => id === page))
  /** Only these are translated. The rest of the page is in English. */
  const meanings = $derived((theme?.groups ?? []).flatMap((group) => group.names.map(({ n }): Piece => [nameSource(names[n - 1]!), names[n - 1]!.meaning])))
  const others = $derived(file ? withoutTheme(names, file.themes) : [])
  const title = $derived(theme?.title ?? titles[page] ?? (textId === 'lsn' ? t('The names of Lalitā') : t('Names by theme')))

  $effect(() => {
    const wanted = textId
    file = null
    failed = false
    loadThemes(wanted).then((loaded) => { if (wanted === textId) file = loaded }, () => { if (wanted === textId) failed = true })
  })

  // The app moves to the top only when the page itself changes, and one theme to the next is the same page.
  let shown: string | undefined
  $effect(() => {
    const [now, name] = [`${textId}/${page}`, Number(rest[1])]
    const moved = shown !== undefined && shown !== now
    shown = now
    tick().then(() => {
      if (page === 'repeats' && name) {
        const entry = same.find((group) => group.some(({ n }) => n === name))
        const details = document.getElementById(`same-${entry?.[0]?.n}`) as HTMLDetailsElement | null
        if (details) details.open = true
        details?.scrollIntoView()
      } else if (moved) window.scrollTo(0, 0)
    })
  })
</script>

{#if page}<p class="back"><a href={themesPage(textId)}>All themes</a></p>{/if}
<div class="top"><h1>{title}</h1><ScriptButton /></div>

{#if page === 'repeats'}
  <p>{same.length} of the names are printed more than once. Open one to see how Śaṅkara’s commentary explains it in each place.</p>
  <p class="quiet">Translated by R. A. Sastry, 1927. The text comes from a machine scan and has not been checked against the book, so expect stray marks.</p>
  {#each same as group (group[0]!.n)}<Repeat same={group} />{/each}
{:else if page === 'commentaries'}
  <Commentaries />
{:else if page === 'questions'}
  <Questions />
{:else if failed}
  <p>The themes could not be loaded. Check your connection, then open this page again.</p>
{:else if file}
  {#if page === 'others'}
    <p>These {others.length} names did not clearly fit a theme, so they were left out of the groups.</p>
    <ul>
      {#each others as name (name.n)}<NameRow {name} />{/each}
    </ul>
  {:else}
    <p>{theme ? t(theme.about) : textId === 'lsn' ? 'The thousand names of Lalitā, grouped by what they mean. A name can be in more than one theme.' : 'The thousand names of Viṣṇu, grouped by what they mean. A name can be in more than one theme.'}</p>
    {#if file.review === 'unreviewed'}
      {#if textId === 'lsn'}
        <p class="quiet">
          <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
          Written by Claude, with a rough scan of Bhāskararāya’s commentary.
        </p>
      {:else}
        <p class="quiet">
          <a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>
          Written by Claude from the 1927 translation of Śaṅkara’s commentary.
        </p>
      {/if}
      <TranslationNote of={meanings} />
    {/if}
    {#if theme}
      {#each theme.groups as group, i (i)}
        {#if group.title}<h2>{group.title}</h2>{/if}
        <ul>
          {#each group.names as { n, note } (n)}<NameRow name={names[n - 1]!} {note} />{/each}
        </ul>
      {/each}
    {:else}
      <ul class="themes">
        {#if textId === 'vsn'}
          <li>
            <a class="opens" href="#/birth-star">
              <strong>Your birth star</strong>
              <span class="about">Find it from your date, time and place of birth, and read the verse that goes with it.</span>
            </a>
          </li>
          <li>
            <a class="opens" href="#/stories">
              <strong>Stories behind the names</strong>
              <span class="about">How he came to be called Dāmodara, Madhusūdana and Govinda, retold from the old books.</span>
            </a>
          </li>
          <li>
            <a class="opens" href="#/names/questions">
              <strong>{t(titles.questions)}</strong>
              <span class="about">See which meanings have stayed with you. No timer and no score.</span>
            </a>
          </li>
        {/if}
        {#each file.themes as item (item.id)}
          <li>
            <a class="opens" href={themesPage(textId, item.id)}>
              <strong>{item.title}</strong>
              <span class="quiet">{numbersIn(item).length} names</span>
              <span class="about">{item.about}</span>
            </a>
          </li>
        {/each}
        {#if textId === 'vsn'}
          <li>
            <a class="opens" href="#/names/repeats">
              <strong>{t(titles.repeats)}</strong>
              <span class="quiet">{same.length} names</span>
              <span class="about">The same name in different places, such as <span class="sanskrit" lang="sa">{show(same[0]![0]!.roman)}</span>, and what the commentary says each time.</span>
            </a>
          </li>
          <li>
            <a class="opens" href="#/names/commentaries">
              <strong>{t(titles.commentaries)}</strong>
              <span class="about">Names that Śaṅkara explains one way and another commentary explains differently.</span>
            </a>
          </li>
          <li>
            <a class="opens" href="#/offering">
              <strong>The names, one by one</strong>
              <span class="about">Say all thousand in order, each with “namaḥ”, a bow.</span>
            </a>
          </li>
          <li>
            <a class="opens" href="#/names/lsn">
              <strong>The names of Lalitā</strong>
              <span class="about">The thousand names of the Goddess in the Lalitā Sahasranāma, grouped in the same way.</span>
            </a>
          </li>
        {:else}
          <li>
            <a class="opens" href="#/names">
              <strong>The names of Viṣṇu</strong>
              <span class="about">The thousand names in the Viṣṇu Sahasranāma, by theme.</span>
            </a>
          </li>
        {/if}
      </ul>
      {#if others.length > 0}<p><a class="more go" href={themesPage(textId, 'others')}>{others.length} names without a theme</a></p>{/if}
    {/if}
  {/if}
{/if}

<style>
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .back { margin: 0; }
  
  .quiet { color: var(--muted); }
  ul { list-style: none; margin: 1rem 0; padding: 0; border-top: 1px solid var(--line); }
  .themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: 0.75rem; border: 0; }
.themes a::after { right: 1.1rem; }
  .themes a {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    align-content: start;
    justify-content: space-between;
    gap: 0.1rem 0.75rem;
    height: 100%;
    padding: 1rem 2.5rem 1rem 1.1rem;
    border: 1px solid var(--line);
    border-radius: var(--edge);
    background: var(--raised);
    color: var(--ink);
  }
  strong { font: 700 1.2rem/1.4 var(--verse); }
  .about { flex: 1 0 100%; }
  .sanskrit { font-family: var(--script); }
  @media (hover: hover) {
    .themes a:hover { border-color: var(--accent); }
  }
</style>
