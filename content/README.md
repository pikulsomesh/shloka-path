# How texts are stored

The full description of every field is in [types.ts](types.ts).

To add a text, follow [the guide](../docs/adding-a-text.md). A job then writes these files.

- `texts/<id>/text.json` gives the title, order, source and licence.
- Every other `.json` file in that folder is a part: `{ "section", "title", "verses": [...] }`. Parts are read in order of file name, and neighbouring files with the same `section` become one section. Files ending in `.data.json` are not parts.
- Verse ids start with the text id, such as `vsn-names-7`.
- `meanings/<language>/<id>.json` holds the longer meanings and explanations of a text, by verse id and by the number of the name. Claude wrote the English ones. Every verse needs one, and a test checks that.
- `sources/` holds the open data that the texts are checked against. `vsn-readings.json` lists where the printed wording differs from it, and `docs/variants.md` is made from that list.
- `themes/vsn.json` groups the names by theme, for `app/names`. It is edited by hand. A `note` says why a name is there when its short meaning does not show it.
- `names.data.json` is written by `tools/import-source.mjs`. Do not edit it by hand.
- `drafts/` holds the short form that `tools/draft-verses.ts` turns into the full format. After that the `.json` file is the one to edit.

`npm test` runs every content check. The rules are in `tests/unit/content.test.ts`.
