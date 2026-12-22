# How texts are stored

The full description of every field is in [types.ts](types.ts).

To add a text, follow [the guide](../docs/adding-a-text.md). A job then writes these files.

- `texts/<id>/text.json` gives the title, order, kind (its shelf in the list of texts), language, source and licence.
- Every other `.json` file in that folder is a part: `{ "section", "title", "verses": [...] }`. Parts are read in order of file name, and neighbouring files with the same `section` become one section. Files ending in `.data.json` are not parts. The app starts with an outline of each text, only its numbers and counts, and fetches the words when they are first needed. A text is fetched whole, except that a part named `<nn>-chapter.json` is fetched by itself, so use that name in long texts. Only `texts/vsn` comes with the app.
- Verse ids start with the text id, such as `vsn-names-7`.
- `meanings/<language>/<id>.json` holds the longer meanings and explanations of a text, by verse id and by the number of the name. Claude wrote the English ones. Every verse needs one, and a test checks that.
- `sources/` holds the open data that the texts are checked against. `vsn-readings.json` lists where the printed wording differs from it, and `docs/variants.md` is made from that list.
- `texts/vsn/names.data.json` is written by `tools/import-source.mjs`. Do not edit it by hand.
- `themes/vsn.json` groups the names by theme, for `app/names`. It is edited by hand. A `note` says why a name is there when its short meaning does not show it.
- `questions/vsn.json` holds the names that the app asks about, sorted into kinds of meaning. Names of one kind mean nearly the same and never stand in one question, so put a new name in the kind it is closest to, and leave out a name whose other explanation belongs to another kind.
- `about/<id>.json` is the page behind a text or a long book, for `app/about`: what the text says about itself, then what came later. Every statement needs a source: a verse (`#/read/<verse id>`, `#/book/<book>/<division>/<chapter>/<verse>`) or a page elsewhere.
- `traditions/vsn.json` puts two commentaries side by side for the names they explain differently, and `offering/vsn.json` holds each name as it is said between “oṃ” and “namaḥ”. Both are edited by hand and unreviewed. A `note` in the second says what is uncertain.
- `news.json` is what readers see under “What is new and next”, newest release first. A feature goes in the release that really contains it, as a title, one line and a link to try it. `date` is the day the release went live. A new `id` brings back the line on Today, so give a release one only when it has something for readers. Then translate the new lines, as in [the guide to languages](../docs/languages.md).
- `drafts/` holds the short form that `tools/draft-verses.ts` turns into the full format. After that the `.json` file is the one to edit.
- The Lalitā Sahasranāma (`lsn`) is written from its drafts by `node tools/draft-names.ts lsn`: the verses, the names with their meanings, and `docs/variants-lsn.md`. Change the drafts, not the `.json` files, until a review file has been applied to them.

`npm test` runs every content check. The rules are in `tests/unit/content.test.ts`.
