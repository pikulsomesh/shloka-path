# Jagannatha

The Odia letters of the app. Made from [Odia OT Jagannatha](https://github.com/OdiaWikimedia/Odia_OT_Jagannatha) V.2, designed by Sujata Patel for TechZ Solutions, which looks like the type of printed schoolbooks. The source file's SHA-256 is `08a6cd54fc82ab205cfb02f19c9b270e9759a212bf31dc543fb4dd56ad52dcb2`.

The font says it is under the SIL Open Font License 1.1 ([OFL.txt](OFL.txt)). Its repository holds the Apache License 2.0. Both allow changing it and putting it in the app, and no name is reserved.

`tools/fonts/jagannatha.py` makes the two files here. It changes these things and no others:

- Two joined letters whose second one had no rule now join, with the small letters the typeface already has: ନ୍ସ, ଟ୍କ, ହ୍ଣ, କ୍ପ. Small ଶ, ଷ and ଢ are made from the full ones.
- r and y after another consonant join: ତ୍ର୍ଯ, ସ୍ତ୍ର୍ଯ.
- Where a visible ୍ remains, େ stands before the second letter, not the first.
- A vowel sign on ଡ଼ or ଢ଼ stays there: ପଢ଼ିବେ. It used to jump to the letter before.
- The signs ା ି ୀ ୁ are drawn plainly: ତି, ରା, କରନ୍ତୁ. The original joins them to some letters, as older print does.
- ୱ is drawn as ଓ with the small mark below, instead of an old form.
- Only Odia letters are kept, without hinting. The mark that limits embedding is taken off, because the licence has no such limit.

The WOFF2 file is for the screen, and the WOFF file goes into PDFs and e-books.
