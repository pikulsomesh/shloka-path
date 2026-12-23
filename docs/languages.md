# The app in other languages

English is the language of the app. A reader can put the menus, buttons, help and the Ekadashi guide in Hindi or Odia. Claude translated them in December 2026. **No reader of Hindi or Odia has checked them yet**.

## What the reader sees

- One choice, **Language**, in Settings, behind the gear of a reading page, and under the globe at the top. It sets the language of the meanings, in nine languages.
- A script that belongs to one language brings the meanings in that language, and leaves the menus as they are. Roman and Devanagari are used for all Sanskrit, so with them the meanings go back to English. This stops once the reader chooses another language, or chooses English beside such a script. The rule is in `app/lib/settings.svelte.ts`.
- For Hindi and Odia there is a tick below it, **Menus and buttons too**, on at first.
- Somebody who chose Hindi or Odia when the choice was only for meanings keeps English menus until they tick it.
- "Aa" at the top of every page, and in the bar of every reading page, opens one panel for both choices (`app/lib/LanguageLetters.svelte`). Choosing a language also puts the verses in its letters, unless the reader has chosen other letters by hand (`scriptFrom` in the settings). Tapping English counts as choosing it, so the meaning then stays in English beside any letters. If the browser asks for one of the other languages, its name stands beside "Aa" until a language is chosen.
- A label with no translation is shown in English.

## Links that set the language

A link such as `https://pikulsomesh.github.io/shloka-path/?language=or&script=odia#/today` opens the app in a language and script. Both are optional, and an unknown value is ignored. The values are the codes in `app/meanings/languages.ts` and `app/lib/scripts.ts`. A link's script does not bring its language along.

- `app/lib/preset.ts` reads and writes these links. Use `linkTo` for any new thing to share, with `app/share/ShareLink.svelte` as its button.
- `followLink` in `app/lib/settings.svelte.ts` applies one. For a new reader the choices are saved on the device, and stay out of what syncs until the reader makes a choice. If they sign in and the account has a language or script, the account's are used.
- Somebody who has been here before gets a bar (`app/share/FromLink.svelte`) to keep the link's choice or go back. Until then `link.own` holds their own choices, and these are what is saved and synced.
- Always change the language, script or menus through `chooseLanguage`, `chooseScript` and `chooseMenus`. A value set directly on `settings` is lost while a link's choice is shown.

## How it works

| Part | What it does |
|---|---|
| `content/labels/<language>.json` | The translations. The English is the key. The app fetches the file only when the language is chosen, and keeps it for offline use |
| `tools/labels/markup.ts` | Finds the English in the markup while the app is built, and has it looked up. A sentence with a link in it is one label: `Read <1>Help</1> first` |
| `app/lib/labels.ts` | Looks a label up. In a script, write `t('Play')` or `` t`Verse ${n}` `` |
| `app/lib/dates.ts` | Writes dates. Chrome cannot write them in Odia, so the names of days and months are labels too |
| `app/books/words.ts` | What a long book says about itself in its `book.json`. Its notes are looked up one sentence at a time, and those that differ only in their numbers share one label. A Sanskrit name without a translation, such as Sṛṣṭi Khaṇḍa, is written in the reader's letters |
| `tests/unit/labels.test.ts` | Fails on a lost value or link, on letters of another script, and on a warning or a line of the Ekadashi guide that has no translation |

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
| The pages for checking breaks and audio, and the speech trial page (`app/coach`). “Check my chanting” is translated | Only for the people who check the app |
| Names of cities, sources and people | They are names |

These passages carry `lang="en"`, so that a screen reader says them in English.
