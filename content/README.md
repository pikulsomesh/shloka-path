# How texts are stored

The full description of every field is in [types.ts](types.ts).

To add a text, follow [the guide](../docs/adding-a-text.md). A job then writes these files.

- `texts/<id>/text.json` gives the title, order, source and licence.
- Every other `.json` file in that folder is a part: `{ "section", "title", "verses": [...] }`. Parts are read in order of file name, and neighbouring files with the same `section` become one section. Files ending in `.data.json` are not parts.
- Verse ids start with the text id, such as `vsn-names-7`.
- `sources/` holds the open data that the texts are checked against.
- `drafts/` holds the short form that `tools/draft-verses.ts` turns into the full format. After that the `.json` file is the one to edit.

`npm test` runs every content check. The rules are in `tests/unit/content.test.ts`.
