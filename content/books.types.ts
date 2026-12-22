/** content/books/<id>/book.json: a book too long to be loaded with the app. Its text is in <division>/<chapter>.txt. */
export interface BookInfo {
  id: string
  title: string
  /** One line on what the book is. */
  about: string
  order: number
  /** The language of the text: "sa" for Sanskrit unless it says otherwise. Marks for long vowels are only for Sanskrit. */
  language?: 'sa' | 'or' | 'awa'
  /** The letters of the chapter files: the app's Roman spelling unless it says otherwise. */
  script?: 'roman' | 'odia' | 'devanagari'
  source: string
  licence: string
  /** Which edition or division of the book this follows, as far as the source says. */
  edition: string
  /** Set when every verse has its meaning in English. */
  meanings?: true
  /** Where the word breaks come from, and why some lines have none, in sentences for the reader. */
  breaks?: string
  /** What the reader gets now and what has been checked, where the usual sentence on the book's page does not fit. */
  state?: string
  /** What is missing or damaged, in sentences for the reader. */
  gaps: string[]
  /** What a division is called, such as "Book" or "Part". */
  divisionName?: string
  divisions: Division[]
}

export interface Division {
  /** The name of the folder, and part of every address. */
  id: string
  title: string
  /** For a part that many people read by itself. It gets its own place on the shelf and its own page, #/book/<book>/<division>. */
  alone?: { title: string; about: string; order: number }
  /** One line about this division, such as which version of the text it holds. */
  note?: string
  chapters: Chapter[]
}

export interface Chapter {
  /** The name of the smaller book that begins with this chapter, such as "Āstīka". The list of chapters gets a heading there. */
  section?: string
  /** The name of the file, and part of every address. */
  id: string
  /** What it is called where "Chapter 7" would be wrong, such as "Dohas 1 to 10". */
  name?: string
  title?: string
  /** Something the reader should know about this chapter, such as verses that are missing in the source. */
  note?: string
  /** The id of a text in content/texts that holds this chapter with word breaks and meanings. */
  detailed?: string
  /** Which part of the chapter that text holds, where it is not the whole chapter, such as "the Daśāvatāra hymn". */
  detailedPart?: string
  /** Set when every verse of this chapter has its meaning in English, in a book where most chapters have none. */
  meanings?: true
}
