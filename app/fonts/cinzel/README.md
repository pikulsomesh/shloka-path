# Cinzel, for the name of the app

`cinzel-name-700.woff2` holds only the letters of "Shloka Path", from version 5.3.1 of `@fontsource/cinzel`. `app/app.css` asks for it with `?inline`, so it is inside the style sheet, and the name never changes shape while a page opens. To make it again:

    npm pack @fontsource/cinzel@5.3.1 && tar xzf fontsource-cinzel-5.3.1.tgz
    python3 -m fontTools.subset package/files/cinzel-latin-700-normal.woff2 --text="Shloka Path" --layout-features=kern,liga --flavor=woff2 --output-file=cinzel-name-700.woff2

The licence is in `OFL.txt`. Any other word needs its letters added here first.
