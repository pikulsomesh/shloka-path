# Shloka Path

A free web app for learning to recite Sanskrit verses, starting with the Viṣṇu Sahasranāma. It runs on phones and laptops, and works offline.

**Open it:** <https://pikulsomesh.github.io/shloka-path/>

- [What is live and what is next](docs/status.md)
- [Languages of the app](docs/languages.md)
- [Decisions](docs/decisions.md)
- [Credits and sources](docs/credits.md)

Word breaks and audio are labelled "unreviewed" until a person has checked them. To suggest a correction, [open an issue](https://github.com/pikulsomesh/shloka-path/issues/new).

## Run it

You need Node.js 22 or newer.

```sh
npm install
npm run dev
```

`npm run check` runs every check that a pull request must pass. The browser tests need `npx playwright install chromium` once.

## Licences

The code is under the [MIT licence](LICENSE). The text and word breaks in `content/` are under [CC BY-SA 4.0](content/LICENSE.md).
