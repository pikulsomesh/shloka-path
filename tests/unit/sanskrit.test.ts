import { expect, test } from 'vitest'
import { countSyllables, pieceProblem, toDevanagari, toRoman, toSounds, withLongMarks } from '../../app/lib/sanskrit'
import { comparable, join, joinAll } from '../../tools/sandhi'

test('splits text into sounds', () => {
  expect(toSounds('kṣetrajño’kṣara')).toEqual(['k', 'ṣ', 'e', 't', 'r', 'a', 'j', 'ñ', 'o', '’', 'k', 'ṣ', 'a', 'r', 'a'])
  expect(countSyllables('rathāṅgapāṇirakṣobhyaḥ')).toBe(8)
})

test('changes script and back', () => {
  for (const [roman, devanagari] of [
    ['kṛtajñaḥ', 'कृतज्ञः'],
    ['aindraḥ', 'ऐन्द्रः'],
    ['bhūtakṛt', 'भूतकृत्'],
    ['padmanābho’maraprabhuḥ', 'पद्मनाभोऽमरप्रभुः'],
  ] as const) {
    expect(toDevanagari(roman)).toBe(devanagari)
    expect(toRoman(devanagari)).toBe(roman)
  }
})

test('marks long e and o, but not ai and au', () => {
  expect(withLongMarks('keśavo vaikuṇṭhaḥ śauriḥ')).toBe('kēśavō vaikuṇṭhaḥ śauriḥ')
})

test('refuses pieces that cannot be chanted', () => {
  expect(pieceProblem(['rathāṅga', 'pāṇi', 'rakṣobhyaḥ'])).toBeNull()
  expect(pieceProblem(['rathāṅga', 'pāṇir', 'akṣobhyaḥ'])).toContain('takes the vowel away')
  expect(pieceProblem(['puruṣo', 'ttamaḥ'])).toContain('two syllables')
  expect(pieceProblem(['bhūtakṛ', 'd', 'bhāvaḥ'])).toContain('no vowel')
  expect(pieceProblem(['viśva', 'ṃbharaḥ'])).toContain('cannot start')
})

test('joins words by their sound changes', () => {
  expect(joinAll(['ratha', 'aṅga', 'pāṇiḥ']).text).toBe('rathāṅgapāṇiḥ')
  expect(join('rathāṅgapāṇiḥ', 'akṣobhyaḥ')).toEqual({ text: 'rathāṅgapāṇirakṣobhyaḥ', change: 'ḥ before a becomes r' })
  expect(join('padmanābhaḥ', 'amaraḥ').text).toBe('padmanābho’maraḥ')
  expect(join('akṣaraḥ', 'eva').text).toBe('akṣaraeva')
  expect(join('bhūtakṛt', 'bhāvaḥ').text).toBe('bhūtakṛdbhāvaḥ')
  expect(join('bhūtakṛt', 'pāṇiḥ')).toEqual({ text: 'bhūtakṛtpāṇiḥ', change: null })
  expect(join('śatrujit', 'śatrutāpanaḥ')).toEqual({ text: 'śatrujicchatrutāpanaḥ', change: 't + ś becomes cch' })
  expect(join('nyagrodhaḥ', 'udumbaraḥ').text).toBe('nyagrodhodumbaraḥ')
  expect(comparable('damayitā’damaḥ')).toBe('damayitādamaḥ')
  expect(comparable('darpado’dṛptaḥ')).not.toBe('darpadodṛptaḥ')
})

test('joins the rarer cases found in the opening and closing verses', () => {
  expect(join('syāt', 'śūdraḥ')).toEqual({ text: 'syācchūdraḥ', change: 't + ś becomes cch' })
  expect(join('namasyan', 'ca').text).toBe('namasyaṃśca')
  expect(join('punaḥ', 'eva').text).toBe('punareva')
  expect(join('cintayantaḥ', 'mām').text).toBe('cintayantomām')
  expect(join('eṣaḥ', 'me').text).toBe('eṣame')
  expect(join('śeṣaḥ', 'me').text).toBe('śeṣome')
  expect(join('te', 'om').text).toBe('taom')
  expect(join('karṇau', 'āśāḥ').text).toBe('karṇāvāśāḥ')
  expect(joinAll(['tapas', 'nidhim']).text).toBe('taponidhim')
  expect(joinAll(['dhanus', 'dharaḥ']).text).toBe('dhanurdharaḥ')
  expect(joinAll(['dus', 'kṛtām']).text).toBe('duṣkṛtām')
  expect(joinAll(['antar', 'stham']).text).toBe('antaḥstham')
})
