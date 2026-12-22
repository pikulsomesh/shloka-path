# Long books

For works of hundreds of chapters. They are not part of the app's first download: a chapter is loaded when it is opened, and kept on the device from then on. A short text belongs in `content/texts`, where every verse can have word breaks and meanings.

## Files

- `<book>/book.json`: title, source, licence, edition, gaps and the list of chapters. The fields are in `content/books.types.ts`.
- `<book>/<division>/<chapter>.txt`: the text of one chapter. The names of the folder and the file are part of the address, `#/book/<book>/<division>/<chapter>/<verse>`, so they must not change.

## A chapter

One block for each verse, with a blank line between blocks:

    12
    @ yudhiṣṭhira uvāca
    pauṣasya kṛṣṇapakṣe tu kiṃ nāmaikādaśī bhavet
    kiṃ nāma ko vidhistasyā etadvistarato vada

    > iti śrīpādme mahāpurāṇe

- The first row is the printed number, such as `12`, `12-13` or `12a`. Leave it out if there is none.
- `@` is who speaks. `>` is prose, such as a closing line.
- `~ doha` names the kind of verse, or of block, such as `~ Peace chant`. Every stanza of a song has the same `~ Song 2`, which is shown once as a heading. `~ shloka sa` also gives its language, where it is not the book's own. A Sanskrit block is in Roman spelling in every book.
- `+ ` under a line holds its word breaks: the line with hyphens, then ` | `, then every word by itself with `+` between the parts of a compound. Leave it out for a line without breaks. The app marks breaks as unreviewed. Say in `breaks` in `book.json` where they come from: `"The breaks were made by Claude."`. `tools/books/dcs-breaks.ts` makes these rows from the Digital Corpus of Sanskrit, and only for lines that it has word for word. `tools/books/add-breaks.ts` makes them from words and meanings written by hand in `content/drafts/<book>`, and checks that the words join into the printed line.
- `= ` is what the verse means, in English. The app marks it as unreviewed. `tools/books/add-meanings.ts` puts a list of them in place.
  Its translations are in `content/book-meanings/<language>/<book>.json`. Changed English is shown as it is until it is translated again: `node tools/book-translations.ts todo or <book>` lists what is missing, and `add` puts it in.
- Each other row is a half verse, in the app's Roman spelling (see `app/lib/sanskrit.ts`): no bars and no digits. The Vedic tone marks U+0951, U+0952 and U+1CDA may follow a vowel.

`tools/books/pack.ts` packs the chapters into files of about 200 KB when the app is built. Nothing else has to change for a new book.

A book in another language names it in `book.json` with `language` and `script`. Its lines are then kept exactly as written, in its own letters, and shown without the Sanskrit reading marks. Odia has its own choice of letters (`app/lib/odia.ts`). A Sanskrit verse printed inside an Odia book stays in Odia letters: name it with `~ Sanskrit` and give it no language.

`tools/books/odia-wikisource.ts` makes the two Odia books from the pages saved in `content/sources/odia`. Run it again after a change there; do not edit their chapters by hand.

A part that many people read by itself, such as the Sundara Kāṇḍa, gets `alone` in `book.json`, with a title, a line about it and an order. It then has its own place on the shelf, its own page and its own saving, and its text is stored once.

`section` on a chapter names the smaller book that begins there, such as the Āstīka in the Ādi Parva. The list of chapters gets a heading at that place.

`tools/books/mahabharata.ts` makes the Mahābhārata from SARIT's file, which is too large to keep here. The top of the script says where it is. English meanings are in `content/sources/mahabharata/meanings`, one row for each verse, and what a Sanskrit teacher should still decide is in `content/sources/mahabharata/doubts`. Change a meaning there and run the script again.

Say in `gaps` and in a chapter's `note` what is missing or damaged. Never fill a gap by guessing.
