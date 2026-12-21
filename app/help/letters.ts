/** The key to the Roman letters. Examples are words of the name verses, which a test checks. */
export interface Letter {
  /** In plain Roman spelling, as the text is stored. */
  letter: string
  say: string
  example?: string
}

export interface LetterGroup {
  title: string
  about?: string
  letters: Letter[]
}

export const letterGroups: LetterGroup[] = [
  {
    title: 'Short vowels',
    about: 'One beat each.',
    letters: [
      { letter: 'a', say: 'u in “but”, never the a in “cat”', example: 'param' },
      { letter: 'i', say: 'i in “sit”', example: 'śivaḥ' },
      { letter: 'u', say: 'u in “put”', example: 'puruṣaḥ' },
      { letter: 'ṛ', say: 'a short r sound used as a vowel. Many people say “ri”, and in the south often “ru”', example: 'kṛṣṇo' },
      { letter: 'ḷ', say: 'like “lri”. Very rare' },
    ],
  },
  {
    title: 'Long vowels',
    about: 'Two beats each. e, ai, o and au are always long, even without a line on top.',
    letters: [
      { letter: 'ā', say: 'a in “father”', example: 'dhātā' },
      { letter: 'ī', say: 'ee in “feet”', example: 'śrīmān' },
      { letter: 'ū', say: 'oo in “food”', example: 'bhūtātmā' },
      { letter: 'ṝ', say: 'ṛ held for two beats. Very rare' },
      { letter: 'e', say: 'ay in “say”, held steady', example: 'keśavaḥ' },
      { letter: 'ai', say: 'close to ai in “aisle”', example: 'vaidyaḥ' },
      { letter: 'o', say: 'o in “go”, held steady', example: 'yogo' },
      { letter: 'au', say: 'ow in “cow”', example: 'śauriḥ' },
    ],
  },
  {
    title: 'After a vowel',
    letters: [
      { letter: 'ṃ', say: 'a hum through the nose. Before a consonant it moves to where that consonant is made, so saṃbhavo sounds like “sambhavo”. A final m is written this way before a consonant, which is so common that it is not shaded', example: 'viśvaṃ' },
      { letter: 'ḥ', say: 'a breath of h. At the end of a line many reciters add a faint echo of the vowel: gatiḥ sounds like “gatihi”', example: 'gatiḥ' },
    ],
  },
  {
    title: 'With a puff of breath',
    about: 'An h after one of these consonants is a breath, and the two letters are one sound.',
    letters: [
      { letter: 'kh', say: 'k-h in “blockhead”', example: 'sukhado' },
      { letter: 'gh', say: 'g-h in “doghouse”', example: 'anagho' },
      { letter: 'ch', say: 'ch-h in “beach house”' },
      { letter: 'jh', say: 'dge-h in “hedgehog”' },
      { letter: 'th', say: 't with a breath, never the th in “thin”', example: 'sthaviro' },
      { letter: 'dh', say: 'd with a breath, never the th in “this”', example: 'mādhavo' },
      { letter: 'ph', say: 'p-h in “uphill”, never an f' },
      { letter: 'bh', say: 'b-h in “clubhouse”', example: 'bhartā' },
    ],
  },
  {
    title: 'With a dot below',
    about: 'Curl the tip of the tongue back to touch the roof of the mouth.',
    letters: [
      { letter: 'ṭ', say: 't with the tongue curled back', example: 'sraṣṭā' },
      { letter: 'ṭh', say: 'the same, with a breath', example: 'śreṣṭhaḥ' },
      { letter: 'ḍ', say: 'd with the tongue curled back', example: 'daṇḍo' },
      { letter: 'ḍh', say: 'the same, with a breath', example: 'dṛḍhaḥ' },
      { letter: 'ṇ', say: 'n with the tongue curled back', example: 'prāṇo' },
      { letter: 'ṣ', say: 'sh with the tongue curled back', example: 'puruṣaḥ' },
    ],
  },
  {
    title: 'Other letters to notice',
    letters: [
      { letter: 't', say: 'softer than in English, with the tongue on the back of the teeth. d and n are made there too', example: 'netā' },
      { letter: 'c', say: 'ch in “chip”, never a k', example: 'cakrī' },
      { letter: 'ś', say: 'sh in “ship”', example: 'śivaḥ' },
      { letter: 's', say: 's in “sun”, never a z', example: 'sarvaḥ' },
      { letter: 'v', say: 'between v and w', example: 'vikramī' },
      { letter: 'ṅ', say: 'ng in “sing”', example: 'maṅgalaṃ' },
      { letter: 'ñ', say: 'ny in “canyon”', example: 'kṛtajñaḥ' },
      { letter: 'kṣ', say: 'k and ṣ run together', example: 'sākṣī' },
      { letter: 'jñ', say: 'differs by region: “gya” in much of the north, closer to “gnya” or “jnya” elsewhere. Follow your teacher', example: 'kṛtajñaḥ' },
    ],
  },
]

/** Close enough to English that the page only names them. */
export const plainLetters = ['b', 'd', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 'y']
