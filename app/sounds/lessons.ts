/**
 * The course. The wording is Claude's own and no Sanskrit reader has checked it. Words and lines are looked up in the
 * Sahasranama, and letters in the key on Help, so that neither can differ from what those show.
 */
import { names, type MeetingRef, type WordRef } from './examples'

/** What different reciters do with the same sound. */
export interface Way {
  who: string
  say: string
}

export interface Question {
  ask: string
  options: string[]
  /** The options are Sanskrit, and are shown in the learner's script. */
  sanskrit?: boolean
  answer: number
  why: string
}

export interface Part {
  title?: string
  text: string[]
  list?: string[]
  /** Rows of the key on Help. */
  letters?: string[]
  words?: WordRef[]
  ways?: Way[]
  /** Words to cut into heavy and light syllables. */
  weigh?: string[]
  /** Two words that meet. */
  meetings?: MeetingRef[]
  /** Names with a change inside. */
  insides?: WordRef[]
  /** A line whose beat can be played, or tapped by the learner, with a button for the next verse. */
  beat?: true
}

export interface Lesson {
  id: string
  group: string
  title: string
  about: string
  parts: Part[]
  questions: Question[]
  /** The line to say aloud at the end. */
  line: { verse: string; line: number }
}

const word = (verse: number, form: string): WordRef => ({ verse: names(verse), form })
const meet = (verse: number, first: string, result: string): MeetingRef => ({ verse: names(verse), first, result })

export const lessons: Lesson[] = [
  {
    id: 'long-and-short',
    group: 'The sounds',
    title: 'Long and short vowels',
    about: 'One beat or two',
    parts: [
      {
        text: [
          'Every Sanskrit vowel is short or long. Say a short one for one beat and hold a long one for two. The long one is not louder, only longer.',
          'This is the habit that changes a beginner’s chanting the most.',
        ],
        letters: ['a', 'ā', 'i', 'ī', 'u', 'ū'],
      },
      {
        title: 'One beat makes a different name',
        text: ['These names stand side by side in their verses. Only the length of the first vowel tells them apart.'],
        words: [word(41, 'karaṇam'), word(41, 'kāraṇam'), word(59, 'varuṇaḥ'), word(59, 'vāruṇaḥ')],
      },
      {
        title: 'Always long, even without a line on top',
        text: ['e, ai, o and au have no short partner in Sanskrit, so they always take two beats.'],
        letters: ['e', 'ai', 'o', 'au'],
      },
      {
        title: 'ṛ is a vowel too',
        text: ['It is short, one beat, and reciters say it differently. Take kṛṣṇaḥ:'],
        ways: [
          { who: 'Much of the north', say: '“ri”, so the name begins like “krish”' },
          { who: 'Much of the south, and often Odisha, Maharashtra and Gujarat', say: '“ru”, so the name begins like “krush”' },
          { who: 'As the old books describe it', say: 'an r that is itself the vowel, with no i or u after it' },
        ],
      },
    ],
    questions: [
      { ask: 'In which name do you hold the first vowel for two beats?', options: ['karaṇam', 'kāraṇam'], sanskrit: true, answer: 1, why: 'Its first vowel is ā, which is long.' },
      { ask: 'How long is the e in vedaḥ?', options: ['One beat', 'Two beats'], answer: 1, why: 'e is always long, although it has no line on top.' },
    ],
    line: { verse: names(41), line: 1 },
  },
  {
    id: 'breath',
    group: 'The sounds',
    title: 'Plain and breathy consonants',
    about: 'k and kh, b and bh',
    parts: [
      {
        text: [
          'Ten consonants come in two kinds, plain and with a puff of breath. The puff is written as an h, but the two letters are one sound.',
          'Hold a hand in front of your mouth and say “pin”, then “spin”. You feel a puff in “pin” and hardly any in “spin”. The plain p of Sanskrit is the one in “spin”. The same goes for k, t and c, where English speakers often add a puff without noticing.',
        ],
        letters: ['kh', 'gh', 'ch', 'jh', 'ṭh', 'ḍh', 'th', 'dh', 'ph', 'bh'],
      },
      {
        title: 'Hear the difference in names',
        text: ['In the first two, the d of one is plain and the dh of the other has the breath. The last vowel differs in length too.'],
        words: [word(14, 'vedaḥ'), word(59, 'vedhāḥ'), word(49, 'sumukhaḥ'), word(17, 'amoghaḥ'), word(44, 'pṛthuḥ'), word(44, 'vaikuṇṭhaḥ')],
      },
      {
        title: 'Two slips to avoid',
        text: [
          'th is never the sound in “thin”, and dh is never the sound in “this”.',
          'ph is a p with breath. Many people today say f instead, but Sanskrit has no f.',
        ],
      },
    ],
    questions: [
      { ask: 'Which name has a breathy consonant?', options: ['damanaḥ', 'pṛthuḥ', 'guruḥ'], sanskrit: true, answer: 1, why: 'Its th is a t with a puff of breath.' },
      { ask: 'Is kh one sound or two?', options: ['One', 'Two'], answer: 0, why: 'It is a single k that lets out breath.' },
    ],
    line: { verse: names(1), line: 1 },
  },
  {
    id: 'tongue',
    group: 'The sounds',
    title: 'Tongue forward, tongue back',
    about: 't and ṭ, d and ḍ, n and ṇ',
    parts: [
      {
        text: [
          'An English t is made on the ridge behind the teeth. Sanskrit has two, one further forward and one further back.',
          'For t, th, d, dh and n, the tip of the tongue touches the back of the teeth. For ṭ, ṭh, ḍ, ḍh and ṇ, it curls back to touch the roof of the mouth. The dot below tells you to curl.',
        ],
        letters: ['t', 'ṭ', 'ḍ', 'ṇ'],
      },
      {
        title: 'Both in one name',
        text: ['In each of these the tongue starts at the teeth and then curls back.'],
        words: [word(92, 'daṇḍaḥ'), word(4, 'sthāṇuḥ'), word(26, 'nārāyaṇaḥ')],
      },
      {
        title: 'Why so many ṇ',
        text: ['After r, ṛ or ṣ in the same word, an n often curls back as well, because the tongue is already there. That is why nārāyaṇaḥ starts with n but has ṇ near its end.'],
      },
    ],
    questions: [
      { ask: 'daṇḍaḥ has two kinds of d. Which one curls back?', options: ['The first', 'The second'], answer: 1, why: 'The second has the dot below, and so has the ṇ just before it.' },
      { ask: 'In which name does the n curl back?', options: ['anantaḥ', 'kṛṣṇaḥ'], sanskrit: true, answer: 1, why: 'The ṣ before it has already curled the tongue.' },
    ],
    line: { verse: names(92), line: 0 },
  },
  {
    id: 'three-s',
    group: 'The sounds',
    title: 'The three s sounds',
    about: 's, ś and ṣ',
    parts: [
      {
        text: [
          's is the s of “sun”, with the tongue near the teeth.',
          'ś is a light sh. The tip stays low, and the middle of the tongue rises towards the roof of the mouth.',
          'ṣ is a darker sh. The tip curls back, as it does for ṭ and ṇ.',
        ],
        letters: ['s', 'ś', 'ṣ'],
      },
      {
        title: 'Different sounds, different names',
        text: ['The first two stand side by side in verse 4, and only the first sound differs. The next two differ in the same way.'],
        words: [word(4, 'sarvaḥ'), word(4, 'śarvaḥ'), word(12, 'samaḥ'), word(62, 'śamaḥ')],
      },
      {
        title: 'Two of them in one name',
        text: ['Say these slowly and feel the tongue move.'],
        words: [word(22, 'śāstā'), word(58, 'suṣeṇaḥ'), word(47, 'sthaviṣṭhaḥ')],
      },
      {
        title: 'Where reciters differ',
        text: [],
        ways: [
          { who: 'Careful recitation', say: 'keeps ś and ṣ apart' },
          { who: 'Much of everyday speech today', say: 'says both as one “sh”' },
        ],
      },
    ],
    questions: [
      { ask: 'Which name begins with the s of “sun”?', options: ['śarvaḥ', 'śivaḥ', 'sarvaḥ'], sanskrit: true, answer: 2, why: 'The other two begin with ś, a light sh.' },
      { ask: 'Where is the tip of the tongue for the ṣ in viṣṇuḥ?', options: ['Near the teeth', 'Curled back'], answer: 1, why: 'The dot below means the same as in ṭ and ṇ: curl back.' },
    ],
    line: { verse: names(4), line: 0 },
  },
  {
    id: 'after-a-vowel',
    group: 'The sounds',
    title: 'ḥ, ṃ and groups said in two ways',
    about: 'Where traditions differ most',
    parts: [
      {
        title: 'ḥ, a breath after a vowel',
        text: [
          'It is called visarga, and it is a light h without any voice. Most names in this text end with it when they stand alone.',
          'At the end of a line you will hear it in two ways:',
        ],
        ways: [
          { who: 'With an echo', say: 'a faint repeat of the vowel: gatiḥ sounds like “gatihi”, viṣṇuḥ like “vishnuhu”, namaḥ like “namaha”. After ai the echo is i, and after au it is u' },
          { who: 'Without an echo', say: 'only the breath, and then silence' },
        ],
      },
      {
        text: ['Follow your teacher or family. If you do say the echo, keep it faint. It is not a syllable of its own and does not count in the beat.'],
      },
      {
        title: 'ṃ, a hum that moves',
        text: [
          'It is called anusvāra. Before k, c, ṭ, t, p and their families, it becomes the nasal made in the same place. So ṃ sounds like m before p, n before t, and ng before k.',
          'Before y, r, l, v, ś, ṣ, s and h there is no such partner, and reciters differ. Take haṃsaḥ:',
        ],
        ways: [
          { who: 'Some', say: 'close the lips lightly, close to “hamsa”' },
          { who: 'Others', say: 'keep the mouth open and let the vowel hum through the nose' },
        ],
      },
      {
        text: ['Try them here:'],
        words: [word(45, 'saṃvatsaraḥ'), word(21, 'haṃsaḥ'), word(52, 'siṃhaḥ')],
      },
      {
        title: 'jñ',
        text: ['No two regions quite agree on this group. Take yajñaḥ:'],
        ways: [
          { who: 'Much of the north', say: '“gya”, as in “yagya”' },
          { who: 'Much of the south', say: 'closer to “gnya”' },
          { who: 'Maharashtra', say: 'often “dnya”' },
          { who: 'As it is spelled', say: 'j and ñ run together, “jnya”' },
        ],
      },
      {
        title: 'hm and hn',
        text: ['Take brahmā and vahniḥ:'],
        ways: [
          { who: 'As they are spelled', say: 'h first, then m or n' },
          { who: 'Also very common', say: 'the other way round, so brahmā sounds like “bramhā” and vahniḥ like “vanhi”' },
        ],
      },
    ],
    questions: [
      { ask: 'If you say an echo after viṣṇuḥ, which one is it?', options: ['ha', 'hi', 'hu'], answer: 2, why: 'The echo repeats the vowel before ḥ, which is u.' },
      { ask: 'What does ṃ sound like in maṅgalaṃ param, before the p?', options: ['m', 'n', 'ng'], answer: 0, why: 'p is made with the lips, so the hum is made there too.' },
    ],
    line: { verse: names(7), line: 1 },
  },
  {
    id: 'heavy-and-light',
    group: 'The rhythm',
    title: 'Heavy and light syllables',
    about: 'What gives a verse its beat',
    parts: [
      {
        text: [
          'The beat of a Sanskrit verse comes from how long its syllables last, not from stressing some of them as in English. A light syllable counts as one beat and a heavy one as two.',
          'A syllable is light unless one of these is true:',
        ],
        list: [
          'Its vowel is long.',
          'ṃ or ḥ follows its vowel.',
          'Two or more consonants follow its vowel, even if the second belongs to the next word. A breathy consonant such as bh counts as one.',
        ],
      },
      {
        title: 'See it in names',
        text: ['A dot is a light syllable and a bar is a heavy one.'],
        weigh: ['karaṇam', 'kāraṇam', 'viṣṇuḥ', 'amṛtyuḥ', 'garuḍadhvajaḥ'],
      },
      {
        text: ['In viṣṇuḥ the i is short, but ṣ and ṇ follow it, so the mouth needs time to say them. That is what makes the syllable heavy. Say both consonants fully and the beat takes care of itself.'],
      },
    ],
    questions: [
      { ask: 'The a in śarvaḥ is short. Is its first syllable heavy?', options: ['Yes', 'No'], answer: 0, why: 'Two consonants, r and v, follow the vowel.' },
      { ask: 'Is the first syllable of vibhuḥ heavy?', options: ['Yes', 'No'], answer: 1, why: 'bh is one breathy consonant, not two, and the i is short.' },
    ],
    line: { verse: names(1), line: 0 },
  },
  {
    id: 'verse-beat',
    group: 'The rhythm',
    title: 'The beat of a whole verse',
    about: 'Four quarters of eight',
    parts: [
      {
        text: [
          'All the name verses have the same metre, called anuṣṭubh. A verse has four quarters with eight syllables each. There is time for a breath after each quarter.',
          'The first four syllables of a quarter are fairly free. The next three carry the tune:',
        ],
        list: [
          'The first and third quarters usually go light, heavy, heavy.',
          'The second and fourth go light, heavy, light. You feel the line come to rest there.',
          'The eighth syllable can be either.',
        ],
      },
      {
        title: 'See it, hear it, tap it',
        text: ['The notes only mark the beat. They are not a melody, and real chanting stretches and pauses more freely.',
          'Then tap the verse yourself, and see where a heavy syllable was cut short.'],
        beat: true,
      },
      {
        title: 'How regular it is',
        text: [
          'We counted the 214 lines of the name verses. Two have a syllable too many. In the other 212, the second half ends light, heavy, light and one more every time, and the first half follows its usual pattern in 179.',
          'So if a line feels as if it stumbles near the end, a vowel was probably held too long or cut short. Some meditation verses before the names use longer metres with their own beat.',
        ],
      },
    ],
    questions: [
      { ask: 'How many syllables are in one quarter?', options: ['Four', 'Eight', 'Sixteen'], answer: 1, why: 'Two quarters make a line of sixteen, and four make the verse.' },
      { ask: 'How does the second quarter end, before its last syllable?', options: ['Light, heavy, light', 'Light, heavy, heavy'], answer: 0, why: 'Light, heavy, heavy belongs to the first and third quarters.' },
    ],
    line: { verse: names(12), line: 0 },
  },
  {
    id: 'why-h-changes',
    group: 'Where words meet',
    title: 'Why ḥ keeps changing',
    about: 'The commonest change in the names',
    parts: [
      {
        text: [
          'In quick speech words run together, and the mouth gets ready for the next sound early. English does it too: “did you” often becomes “didju”. Sanskrit writes the change down. It is called sandhi, “joining”.',
          'You never have to work these out while you chant. The verses already print the changed sound, and the app shades it. Knowing why helps you hear the name inside. In the examples below, the second word ends as it does by itself.',
        ],
      },
      {
        title: 'aḥ becomes o before a soft sound',
        text: [
          'Soft sounds are those said with the voice, such as g, j, d, b, the nasals, y, r, l, v and h. ḥ has no voice, so it gives way. The old grammarians explain it as a turning into u, and a + u makes o.',
        ],
        meetings: [meet(3, 'yogaḥ', 'yogo yogavidāṃ netā'), meet(9, 'īśvaraḥ', 'īśvaro vikramī'), meet(21, 'damanaḥ', 'damano haṃsaḥ')],
      },
      {
        title: 'Before a, the a falls silent too',
        text: ['aḥ and a together become one long o. The mark ’ shows where the a was. It has no sound.'],
        meetings: [meet(2, 'kṣetrajñaḥ', 'kṣetrajño’kṣaraḥ'), meet(23, 'nimiṣaḥ', 'nimiṣo’nimiṣaḥ')],
      },
      {
        title: 'After other vowels, ḥ becomes r',
        text: ['After i, u and the other vowels except a and ā, the breath turns into r when a vowel or a soft sound comes next.'],
        meetings: [meet(1, 'viṣṇuḥ', 'viṣṇurvaṣaṭkāraḥ'), meet(4, 'nidhiḥ', 'nidhiravyayaḥ'), meet(11, 'sarvādiḥ', 'sarvādiracyutaḥ')],
      },
      {
        title: 'Before c and t, ḥ becomes a hiss',
        text: ['The breath moves to where the next sound is made. That gives ś before c, and s before t, just as in the lesson on the three s sounds.'],
        meetings: [meet(15, 'caturdaṃṣṭraḥ', 'caturdaṃṣṭraścaturbhujaḥ'), meet(37, 'aśokaḥ', 'aśokastāraṇaḥ')],
      },
      {
        title: 'Sometimes it only disappears',
        text: ['aḥ loses its ḥ before any vowel but a, and āḥ loses it before every vowel and soft sound. The two words then stand side by side with a small gap.'],
        meetings: [meet(48, 'yajñaḥ', 'yajña ijyaḥ'), meet(80, 'sumedhāḥ', 'sumedhā medhajaḥ')],
      },
      {
        title: 'And sometimes it stays',
        text: ['Before k, p, ś, ṣ and s it is printed unchanged. Before the three s sounds, some reciters let it melt into the next one, so sarvaḥ śarvaḥ sounds like “sarvaś śarvaḥ”. Both are accepted.'],
        meetings: [meet(4, 'sarvaḥ', 'sarvaḥ śarvaḥ')],
      },
    ],
    questions: [
      { ask: 'The verse prints viṣṇur. What is the word on its own?', options: ['viṣṇuḥ', 'viṣṇu', 'viṣṇo'], sanskrit: true, answer: 0, why: 'The r stands for ḥ, because a soft sound follows.' },
      { ask: 'Why does yogaḥ become yogo before yogavidāṃ?', options: ['It is a different name', 'y is a soft sound'], answer: 1, why: 'The name and its meaning stay the same. Only the sound changes.' },
    ],
    line: { verse: names(4), line: 1 },
  },
  {
    id: 'other-changes',
    group: 'Where words meet',
    title: 'Vowels that merge and other changes',
    about: 'Hearing the parts inside a long name',
    parts: [
      {
        title: 'Two vowels become one',
        text: ['Where one part ends in a vowel and the next begins with one, they usually merge. Many long names are built like this, and hearing the parts makes them easier to remember.'],
        insides: [word(12, 'puṇḍarīkākṣaḥ'), word(6, 'hṛṣīkeśaḥ'), word(40, 'dāmodaraḥ'), word(29, 'naikarūpaḥ')],
      },
      {
        title: 'i becomes y, and u becomes v',
        text: ['Before a different vowel they turn into the consonant closest to them. Say u and then a quickly, and you will hear it happen.'],
        insides: [word(66, 'svakṣaḥ')],
      },
      {
        title: 't follows its neighbour',
        text: ['Before a soft sound t becomes d, and before n it becomes n. With ś it makes cch.'],
        meetings: [meet(1, 'bhūtakṛt', 'bhūtakṛdbhūtabhṛt'), meet(90, 'guṇabhṛt', 'guṇabhṛnnirguṇaḥ'), meet(27, 'śiṣṭakṛt', 'śiṣṭakṛcchuciḥ')],
      },
      {
        title: 'm becomes ṃ',
        text: ['A final m before a consonant is written ṃ and said where that consonant is made. Before a vowel it stays m.'],
        meetings: [meet(41, 'karaṇam', 'karaṇaṃ kāraṇam')],
      },
      {
        title: 's becomes ṣ',
        text: ['Inside a name, s often curls back after i, u, e and similar vowels. The n further on can then curl back too.'],
        insides: [word(58, 'suṣeṇaḥ')],
      },
    ],
    questions: [
      { ask: 'Which two parts make dāmodaraḥ?', options: ['dāma + udaraḥ', 'dāmo + daraḥ'], sanskrit: true, answer: 0, why: 'a + u becomes o, so the o hides the end of one part and the start of the other.' },
      { ask: 'The verse prints bhūtakṛd. What is the last sound of the name on its own?', options: ['d', 't'], answer: 1, why: 'It is bhūtakṛt. The t softens to d because bh follows.' },
    ],
    line: { verse: names(27), line: 0 },
  },
]

export const lessonAt = (id: string | undefined): Lesson | undefined => lessons.find((lesson) => lesson.id === id)
