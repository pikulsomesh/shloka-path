/**
 * The twenty lessons. A letter is written as:
 *   k      a consonant, shown with the a that every consonant carries
 *   +i     a vowel sign, shown on the letter na
 *   a      a vowel on its own, as at the start of a word
 *   p-r    joined letters
 *   t.     a consonant with no vowel, as at the end of a word
 *   ṃ, ḥ   the marks after a vowel, shown on na
 * The order follows how often each one comes in the thousand names, so that the first lesson already has names to read.
 */
export type Letter = string

export interface Lesson {
  /** Saved with the learner's progress, so it stays the same when lessons move. */
  id: string
  group: string
  letters: Letter[]
  /** What is new about these letters in every script. */
  about: string
}

const lesson = (group: string, id: string, letters: string, about: string): Lesson => ({ id, group, letters: letters.split(' '), about })

const first = 'First letters'
const joined = 'Joined letters'
const last = 'The rest'

export const lessons: Lesson[] = [
  lesson(first, 'rama', 'n r m v +ā ḥ', 'Every consonant carries a short a. A sign changes that a into another vowel, and ḥ is a mark after it.'),
  lesson(first, 'kavi', 'a d t k +i', 'A vowel has a letter of its own only when no consonant comes before it. Otherwise it is a sign.'),
  lesson(first, 'guru', 'g p +u +ī', 'Two more signs, for u and the long ī.'),
  lesson(first, 'shiva', 's h ś y +ū', 'The short and the long u sit in the same place. Look at how their shapes differ.'),
  lesson(first, 'bhuta', 'bh j +ṛ', 'The vowel ṛ is a sign too.'),
  lesson(first, 'narayana', 'ṣ ṇ +o', 'With these you can read Nārāyaṇa.'),
  lesson(first, 'keshava', 'dh l +e', 'With these you can read Keśava and Mādhava.'),
  lesson(first, 'bala', 'b c ā', 'The long ā on its own is the letter for a with the sign you know.'),
  lesson(joined, 'r-after', 'p-r ś-r k-r t-r', 'When no vowel comes between two consonants, they join into one shape. Here r is the second of the two.'),
  lesson(joined, 'r-before', 'r-v r-m r-t', 'When r comes first, it becomes a small mark at the top of the letter that follows. Say the r first.'),
  lesson(joined, 'own-shapes', 'k-ṣ j-ñ ñ', 'Two joined letters whose parts are hard to see. Learn them as letters of their own.'),
  lesson(joined, 'v-and-y', 'ś-v s-v v-y t-y', 'v and y often come second.'),
  lesson(joined, 'with-s', 's-t s-th th', 'The letter s joins to t and th.'),
  lesson(joined, 'nasals', 'ṃ ṅ ṅ-g n-d n-t', 'ṃ is a mark after the vowel. The other nasals join to the consonant that follows.'),
  lesson(joined, 'atma', 't-m t-t d-dh', 'With these you can read ātmā and siddhaḥ.'),
  lesson(joined, 'vishnu', 'ṣ-ṇ ṣ-ṭ ṣ-ṭh ṭ ṭh', 'With these you can read Viṣṇu and Kṛṣṇa.'),
  lesson(last, 'no-vowel', 't. n. m. k.', 'A small stroke below a letter takes its a away. It comes mostly at the end of a word.'),
  lesson(last, 'mukha', 'kh gh ḍ ṇ-ḍ +ai', 'Less common letters, and the sign for ai.'),
  lesson(last, 'alone', 'u e ī p-t k-t', 'Three more vowels that can start a word, and two more joined letters.'),
  lesson(last, 'three', 'i ṛ n-d-r t-t-v +au', 'Sometimes three consonants join. Read them from left to right and from top to bottom.'),
]

export const lessonAt = (id: string | undefined): Lesson | undefined => lessons.find((one) => one.id === id)
