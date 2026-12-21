# Applying a review file

Somesh reviews at `#/review` and hands over a file named `shloka-path-review-<date>.json`. To apply it:

```sh
node tools/review/apply.ts <file> --dry-run
node tools/review/apply.ts <file>
npm test
```

The tool changes the verses in `content/texts/`, records each answer in `content/review/decisions.json` and sets the "approved" labels. It lists every answer it could not use, with the reason. Applying a file twice does no harm.

Then, in the same pull request:

- Fix what the notes ask for. A fixed item returns to the review list by itself.
- For each corrected word, rewrite its `note` and `alternatives` if they no longer fit.

If a content edit makes the check for unearned labels fail, run `node tools/review/apply.ts --labels`. Never write "approved" by hand, and only apply files that came from Somesh.
