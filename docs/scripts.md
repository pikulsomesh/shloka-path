# Other Indian scripts

Only Roman text is stored. `app/lib/scripts.ts` writes it in Bengali, Gujarati, Kannada, Malayalam, Odia, Tamil and Telugu, with the same hyphens and reading marks. No reader of these scripts has checked the result yet.

Most letters sit at the same place in each Unicode block, so they are found from the Devanagari letter. The exceptions:

| Script | Choice |
|---|---|
| Telugu, Kannada | A nasal before a sound of its own row is the anusvara: గోవింద. This is how both are normally printed |
| Malayalam | The same only for ṅ before kh, g, gh and m before b, bh (ശംഖ, അംബര). The others have joined letters. r before a consonant other than y is ർ, and a final n is ൻ |
| Bengali | v and b are both ব. y after a vowel is য়. t is ৎ unless it joins the next letter |
| Odia | v is ବ, but ୱ when joined below another letter. y after a vowel or below a consonant other than r is ୟ, otherwise ଯ |
| Gujarati | None |
| Tamil | Raised numbers for the sounds that Tamil lacks: க க² க³ க⁴ for k kh g gh. jh is ஜ². ṛ is ருʼ, ṃ is ம்ʼ, ḥ is ꞉, and a dropped a is ऽ. ந starts words and stands before t, th, d, dh, and ன is used elsewhere |

## What is lost

- Bengali and Odia do not show v and b apart. The app says so beside the choice of script.
- In Telugu, Kannada and Malayalam, ṃ and the nasal it stands for look the same. They sound the same.
- In Tamil, m̐ (one word in the text) looks like ṃ.
- In a compound, a second part that begins with y (Bengali, Odia) or n (Tamil) gets the letter used inside a word.

## Checks

`tests/unit/scripts.test.ts` turns every line, piece and word into each script and back, and allows only the losses above. It also checks that a line drawn piece by piece equals the whole line, and holds common words in their usual spelling.

On 2026-12-21 all 3,295 different lines and words were compared once with [Aksharamukha](https://github.com/virtualvinodh/aksharamukha), an established converter, before the nasal and ৎ rules were added to match it. What still differs is by choice: v in Odia, the letters for y, final m, ṃ before p and b, and oṃ. Every letter was also checked against the fonts.

## Fonts

Tiro Bangla, Kannada, Tamil and Telugu, Noto Serif Gujarati, Jagannatha for Odia, and Gayathri for Malayalam, because it joins letters such as ഷ്ണ that Noto Serif Malayalam leaves apart. All have the SIL Open Font License. Somesh chose Jagannatha, which looks like printed schoolbooks, over Noto Serif Oriya. It also writes the menus and meanings in Odia. It left many joined letters apart, so `tools/fonts/jagannatha.py` adds rules for them: [app/fonts/jagannatha/README.md](../app/fonts/jagannatha/README.md). Each is 28 to 100 KB, is downloaded only when its script is chosen, and then works offline.

## Learning to read

`app/learn-script/` teaches Devanagari and Odia in twenty lessons at `#/learn-script`. The letters come in the order the thousand names need them, and the shapes come from the same rules as above. The short notes on shapes and the pairs that are easy to mix up are in `scripts.ts` there. No reader of either script has checked them. Another script needs its own notes and pairs in that file.
