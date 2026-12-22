# Downloading a text or a book

Every text and every long book can be saved as a PDF or an e-book (EPUB 3), in any of the nine scripts, all of it or one part. The page is `#/download/<id>`, and for a long book also `#/download/<id>/<part>/<chapter>`. The older address `#/print` opens the same page. The code is in `app/download` and `app/booklet`.

## How it works

The file is made on the reader's device. Nothing is sent anywhere, and nothing is stored apart from the typefaces and the shaping program (about 1.1 MB for all scripts), which are fetched on the first download and then work offline.

| Part | What it does |
|---|---|
| `from-text.ts`, `from-book.ts` | Gather the verses, meanings, notes and credits into one plain form (`copy.ts`). A long book is read chapter by chapter |
| `shaping.ts` | Joins the letters of Indian scripts with [HarfBuzz](https://github.com/harfbuzz/harfbuzzjs) (MIT), the program that Chrome and Firefox use for the same work |
| `pdf.ts`, `pdf-file.ts` | Lay out the pages. The typefaces are inside, so the file looks the same everywhere, and the words can be searched and copied |
| `epub.ts`, `zip.ts` | Write the e-book, also with the typefaces inside |
| `SaveFile.svelte` | The buttons. An iPhone or iPad saves through its share sheet, because an installed app there cannot save in another way |

## Rules

- Every file says at the start, and a PDF at the foot of every page, what is unreviewed. This cannot be turned off.
- Every file ends with its source, its licence and, for a long book, its edition and what is missing.
- A book in Odia or Awadhi keeps its language. Only the letters change, and the language is named under the title.
- Full pages are Letter size in the United States, Canada, Mexico and the Philippines, and A4 elsewhere.

## Checked

- `tests/unit/download` finds a typeface for every letter of every text in every script.
- EPUBCheck found no errors in the Viṣṇu Sahasranāma in Odia, Roman and Tamil.
- A PDF of 19,600 verses in Odia (2,110 pages, 10 MB) took 5 seconds on a computer. A phone is slower.
- Not tried: a real phone, tablet or e-reader, a real printer, Safari, and how each reading app treats the typefaces.
