# Cinzel, for the name of the app

`cinzel-name-700.woff2` holds only the letters of "Śloka Path", from version 5.3.1 of `@fontsource/cinzel`. `app/app.css` asks for it with `?inline`, so it is inside the style sheet, and the name never changes shape while a page opens. To make it again:

    npm pack @fontsource/cinzel@5.3.1 && tar xzf fontsource-cinzel-5.3.1.tgz
    for part in latin latin-ext; do python3 -m fontTools.subset package/files/cinzel-$part-700-normal.woff2 --text="Śloka Path" --layout-features=kern,liga --output-file=$part.ttf; done
    python3 -m fontTools.merge latin.ttf latin-ext.ttf --output-file=both.ttf
    python3 -m fontTools.subset both.ttf --text="Śloka Path" --layout-features=kern,liga --flavor=woff2 --output-file=cinzel-name-700.woff2

The Ś is in the second file, so the two are joined.

The licence is in `OFL.txt`. Any other word needs its letters added here first.
