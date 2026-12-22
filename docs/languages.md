# The app in other languages

English is the language of the app. A reader can put the menus, buttons, help and the Ekadashi guide in Hindi or Odia. Claude translated them in December 2026. **No reader of Hindi or Odia has checked them yet**, and the app says so beside the choice.

## What the reader sees

- One choice, **Language**, in Settings, behind the gear of a reading page, and under the globe at the top. It sets the language of the meanings, in nine languages.
- A script that belongs to one language brings the meanings in that language, and leaves the menus as they are. Roman and Devanagari are used for all Sanskrit, so with them the meanings go back to English. This stops once the reader chooses another language, or chooses English beside such a script. The rule is in `app/lib/settings.svelte.ts`.
- For Hindi and Odia there is a tick below it, **Menus and buttons too**, on at first.
- Somebody who chose Hindi or Odia when the choice was only for meanings keeps English menus until they tick it.
- On a first visit Home shows the nine languages as buttons, each by its own name. It goes once one is chosen, or once the welcome is closed. Somebody who has been here before sees it only if their browser asks for one of the other languages, which is then marked. The app never changes its language by itself.
- A label with no translation is shown in English.

## How it works

| Part | What it does |
|---|---|
| `content/labels/<language>.json` | The translations. The English is the key. The app fetches the file only when the language is chosen, and keeps it for offline use |
| `tools/labels/markup.ts` | Finds the English in the markup while the app is built, and has it looked up. A sentence with a link in it is one label: `Read <1>Help</1> first` |
| `app/lib/labels.ts` | Looks a label up. In a script, write `t('Play')` or `` t`Verse ${n}` `` |
| `app/lib/dates.ts` | Writes dates. Chrome cannot write them in Odia, so the names of days and months are labels too |
| `app/books/words.ts` | What a long book says about itself in its `book.json`. Its notes are looked up one sentence at a time, and those that differ only in their numbers share one label. A Sanskrit name without a translation, such as Sṛṣṭi Khaṇḍa, is written in the reader's letters |
| `tests/unit/labels.test.ts` | Fails on a lost value or link, on letters of another script, and on a warning, an "Unreviewed" label or a line of the Ekadashi guide that has no translation |

To change a screen, write plain English as before. The new words show in English until they are translated:

```sh
node tools/labels.ts report              # how much is done, and what is missing
node tools/labels.ts todo hi > todo.tsv  # the English, and where it is used
node tools/labels.ts add hi done.tsv     # the English, a tab, the translation
```

## Adding a language

1. Translate the list from `node tools/labels.ts todo bn`, and put it in with `add bn`. The app finds the new file by itself.
2. Look at every screen at 320 pixels wide. The menu entries must stay on one row.
3. Add the language to the test of letters in `tests/unit/labels.test.ts`, and to `docs/credits.md`.

## What stays in English

| Where | Why |
|---|---|
| The lessons on sounds, the story behind each text, notes on words, and the notes on the offering forms and prayers | Long texts, which need a careful round of their own. Their buttons and headings are translated |
| The meanings of the verses in the long books | Many thousands, and still drafts in English |
| The 1927 commentary | It is a published English book |
| The pages for checking breaks and audio, and the hidden speech trial | Only for the people who check the app |
| Names of cities, sources and people | They are names |

These passages carry `lang="en"`, so that a screen reader says them in English.
