# Review

## What the app says about it

- The app has no "Unreviewed" labels, and no sentences saying that nobody has checked something. Somesh decided this on 2026-12-22. `tests/unit/wording.test.ts` keeps it so.
- The app never says or suggests that a person has checked something either.
- It does state facts about a text: its source and licence, another reading, a missing verse, a word that can be divided in two ways, and that a voice is a computer's. The Credits page says which parts were written with Claude.
- The state of review stays in the data (`review` in `content/`, and `content/review/decisions.json`) and in docs/status.md. As of 2026-12-22 no person has approved any word break, meaning, translation or recording.

# Applying a review file

Somesh reviews at `#/review` and hands over a file named `shloka-path-review-<date>.json`. To apply it:

```sh
node tools/review/apply.ts <file> --dry-run
node tools/review/apply.ts <file>
npm test
```

The tool changes the verses in `content/texts/` and the meanings in `content/meanings/en/`, records each answer in `content/review/decisions.json` and sets the "approved" labels. It lists every answer it could not use, with the reason. Applying a file twice does no harm.

Then, in the same pull request:

- Fix what the notes ask for. A fixed item returns to the review list by itself.
- For each corrected word, rewrite its `note` and `alternatives` if they no longer fit.

- A corrected meaning in `content/meanings/en/` puts its translations out of date, and the app then shows English there. See `tools/translations.ts`.

Files named `shloka-path-check-<date>.txt` come from people Somesh invited. The tool refuses them on purpose: Somesh adds them in the app and decides on each answer first. A checker's name stays on Somesh's device and is never written to this repository.

If a content edit makes the check for unearned labels fail, run `node tools/review/apply.ts --labels`. Never write "approved" by hand, and only apply files that came from Somesh.
