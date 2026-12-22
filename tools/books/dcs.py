"""Writes the chapters of a long book from the Digital Corpus of Sanskrit (CC BY 4.0).

python3 tools/books/dcs.py <folder with the .conllu files of one text> <content/books/id> <chapter abbreviations in order>

For the Rāmāyaṇa the abbreviations are Bā Ay Ār Ki Su Yu Utt, and the divisions become 1 to 7. The corpus's own verse
numbers are kept, so a verse that is missing there shows as a gap in the numbers. The gaps are printed.
"""
import re
import sys
import unicodedata
from pathlib import Path

source, out, books = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
for file in sorted(source.glob('*.conllu')):
    found = re.search(r'-\S+, (\S+), (\d+)-\d+\.conllu$', unicodedata.normalize('NFC', file.name))
    if not found:
        sys.exit(f'{file.name} is not named as expected')
    division, chapter = str(books.index(found[1]) + 1), found[2]
    verses: dict[int, list[str]] = {}
    line = ''
    for row in unicodedata.normalize('NFC', file.read_text('utf8')).split('\n'):
        if row.startswith('# text = '):
            line = ' '.join(row[9:].replace("'", '’').replace('\uffb1', 'ḷ').split())  # The corpus holds a damaged ḷ in kḷpta.
        elif row.startswith('# sent_counter = '):
            verses.setdefault(int(row[17:]), []).append(line)
    missing = [n for n in range(1, max(verses) + 1) if n not in verses]
    if missing:
        print(f'{division}/{chapter}: missing {missing}')
    folder = out / division
    folder.mkdir(parents=True, exist_ok=True)
    (folder / f'{chapter}.txt').write_text('\n\n'.join('\n'.join([str(n), *lines]) for n, lines in verses.items()) + '\n', 'utf8')
