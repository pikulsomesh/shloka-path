# How to add a text

You write one plain text file. The app needs no code change.

## Steps

1. [Start a new file from the template](https://github.com/pikulsomesh/shloka-path/new/main?filename=texts/new-text.txt&value=title%3A%20Name%20of%20the%20text%0Asource%3A%20Where%20you%20took%20it%20from%2C%20such%20as%20a%20book%2C%20its%20edition%20and%20page%0Alicence%3A%20Public%20domain%0Alanguage%3A%20sa%0A%0A%23%20Title%20of%20the%20first%20part%0A%0A%2F%2F%20A%20heading%2C%20or%20any%20Sanskrit%20line%20that%20is%20not%20verse%2C%20starts%20with%20an%20arrow.%0A%3E%20%E0%A4%B6%E0%A5%8D%E0%A4%B0%E0%A5%80%E0%A4%83%0A%0A%E0%A4%B6%E0%A5%81%E0%A4%95%E0%A5%8D%E0%A4%B2%E0%A4%BE%E0%A4%AE%E0%A5%8D%E0%A4%AC%E0%A4%B0%E0%A4%A7%E0%A4%B0%E0%A4%82%20%E0%A4%B5%E0%A4%BF%E0%A4%B7%E0%A5%8D%E0%A4%A3%E0%A5%81%E0%A4%82%20%E0%A4%B6%E0%A4%B6%E0%A4%BF%E0%A4%B5%E0%A4%B0%E0%A5%8D%E0%A4%A3%E0%A4%82%20%E0%A4%9A%E0%A4%A4%E0%A5%81%E0%A4%B0%E0%A5%8D%E0%A4%AD%E0%A5%81%E0%A4%9C%E0%A4%AE%E0%A5%8D%20%E0%A5%A4%0A%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%B8%E0%A4%A8%E0%A5%8D%E0%A4%A8%E0%A4%B5%E0%A4%A6%E0%A4%A8%E0%A4%82%20%E0%A4%A7%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%AF%E0%A5%87%E0%A4%A4%E0%A5%8D%20%E0%A4%B8%E0%A4%B0%E0%A5%8D%E0%A4%B5%E0%A4%B5%E0%A4%BF%E0%A4%98%E0%A5%8D%E0%A4%A8%E0%A5%8B%E0%A4%AA%E0%A4%B6%E0%A4%BE%E0%A4%A8%E0%A5%8D%E0%A4%A4%E0%A4%AF%E0%A5%87%20%E0%A5%A5%20%E0%A5%A7%20%E0%A5%A5%0Ameaning%3A%20What%20the%20verse%20means%2C%20on%20one%20line.%20You%20can%20leave%20this%20out.%0A). GitHub opens it with an example filled in.
2. Rename the file, such as `narayana-kavacha.txt`. Use small letters, digits and hyphens. The name becomes part of every verse's address, so it cannot change later.
3. Replace the example with your text, then press **Commit changes** and choose **Create a new branch and start a pull request**.
4. Wait about a minute. A job drafts the text and leaves a comment on the pull request that says what to check.
5. If the comment lists something under "Must be fixed", edit your file in the same pull request. The job then drafts it again.
6. When `check` is green, merge. The text goes live, marked "Unreviewed".

Only people who can write to this repository can start the job. Anyone else can suggest a text in an issue.

## What you may add

The source must allow it. Old and traditional verses are free to use, but a modern translation, introduction or edited edition may not be. **Do not use sanskritdocuments.org.** Its terms do not allow copying its files into other apps, and the job refuses a file that names it as the source.

## The file

The top has four lines that must be there, then an empty line.

| Line | Meaning |
|---|---|
| `title:` | Name shown in the app |
| `source:` | Where the text came from |
| `licence:` | Such as `Public domain` or `CC BY-SA 4.0` |
| `language:` | `sa` for Sanskrit, `or` for Odia or `awa` for Awadhi. The app names every language but Sanskrit beside the title |
| `script:` | Optional: `devanagari`, `iast`, `itrans` or `hk` (Harvard-Kyoto). Without it, the job works it out |
| `order:` | Optional: place in the list of texts. Without it, the text goes last |
| `kind:` | Optional: its shelf in the list of texts, one of `names`, `scripture`, `venkatesha`, `hymns` or `prayers`. Without it, `hymns` |

In the Library, a book also has a deity, a finer kind such as Suktams, and one line on what it is. Add them for `text/<id>` (or `book/<id>` for a long book) in `content/library.json`. The names to use are in `app/library/filing.ts`. Until then the book stands under its kind alone.

After that:

| What you type | What it is |
|---|---|
| Two or more lines in a row | One verse. Put each half verse, or each quarter, on its own line |
| An empty line, or `॥` or `\|\|` | The end of a verse |
| `॥ १२ ॥` or `\|\| 12 \|\|` | The end of verse 12. Without any numbers, verses are counted from 1 |
| `# Title` | A new part, such as a chapter |
| `> line` | Prose, such as a heading or closing line. It is not checked for metre |
| `अर्जुन उवाच` | A speaker, on its own line above the verse |
| `meaning: ...` | Under a verse: what it means, on one line |
| `metre: vasantatilaka` | Under a verse: the metre, if the job gets it wrong. The names are in [metre.ts](../app/lib/metre.ts). Use `prose` for no metre, and `names` for a list with one name on each line |
| `metre note: ...` | Under a verse: why a line really has too many or too few syllables |
| `// ...` | A note to yourself, which the job skips |

A hyphen inside a word is kept as an "easy to say" break. The job adds breaks only to words that have none.

## What the job does, and what it cannot do

- It turns any of the four spellings into the app's Roman spelling, and names every letter that it could not read.
- It works out the metre and names lines with the wrong number of syllables, or with a long or short syllable in an unusual place. An unusual place is often a typing slip, but old poems do have irregular lines.
- It drafts the "easy to say" breaks from syllables and from words in the texts already here.
- It works out how each word looked before it met the next one, such as `namaḥ` from `namo`.
- **It does not divide compounds by meaning.** Those words are marked uncertain until someone divides them. A division copied from another text is marked "likely", never "sure".

## Dividing the words by meaning

This step needs someone who knows Sanskrit, or Claude, and can wait until after the text is live. For a few words, edit `parts`, `confidence` and `note` in `content/texts/<name>/`.

For a whole chapter, write a short draft instead and let [draft-passage.ts](../tools/draft-passage.ts) build the file. The draft lists each line, then its words with their parts and a short meaning. The format is explained at the top of that tool, and [padma-purana-6-40.txt](../content/drafts/padma-purana-6-40.txt) is a full example. It refuses a division that does not join back into the printed line. The file it makes replaces the drafted one, so keep the same verse ids.

## Keeping the app quick to open

Nothing has to be set. Only the Viṣṇu Sahasranāma comes with the app. Of every other text it starts with an outline, made by `tools/outlines.ts`: which verses there are, their metre and how many lines each has. The words and meanings are fetched when they are first needed, and saved on the device after the first visit. [chapters.ts](../app/lib/chapters.ts) explains how.

- A page is drawn once the text that its address names is here. If a page always needs other texts, name them in `needs` in its `plugin.ts`.
- Code that reads `line.printed`, `line.words` or `verse.meaning` while a page is drawn starts the fetching, and is drawn again by itself when they arrive. Code that reads them once, such as for making a file, first waits for `fetchVerses(ids)` or `fetchAll()`.
- Do not read words when a file is first loaded, outside a function. That would fetch every text before the first page is drawn.
- Name a part `<nn>-chapter.json` when a text is so long that its chapters should be fetched one at a time.

## Correcting a text

Before the text is merged, edit your file in `texts/`. If you have already corrected the drafted files by hand, the job leaves them alone.

After it is merged, edit `content/texts/<name>/`, because that is what the app reads. The file in `texts/` is only the starting point. The fields are described in [types.ts](../content/types.ts).

To draft on your own computer, run `node tools/newtext/cli.ts texts/<name>.txt`.

## Longer works

Use one file for each chapter, such as `padma-purana-6-71.txt`. A single file with a `# Title` for each part also works, but everything in it then has to be right before any of it can go live.
