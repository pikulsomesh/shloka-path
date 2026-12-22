// Divisions that the program in dcs-breaks.ts takes over wrongly from the corpus, or guesses wrongly, each at its verse.
// Found by Claude's second reading on 22 December 2026 and a search for the same slips in all seven books. No person has
// checked them. A run stops when the wrong division is no longer there, so that no correction outlives its reason.

/** `<book>/<division>/<chapter>.<verse>`: the words as the program gives them, and as they should be. */
export const BREAK_CORRECTIONS: Record<string, [given: string, corrected: string]> = {
  // Instrumental, not genitive.
  'ramayana/1/36.26': ['devyāḥ', 'devyā'],
  'ramayana/2/6.4': ['vaidehyāḥ', 'vaidehyā'],
  'ramayana/2/13.4': ['kaikeyyāḥ', 'kaikeyyā'],
  'ramayana/2/14.11': ['kaikeyyāḥ', 'kaikeyyā'],
  'ramayana/2/117.9': ['anāvṛṣṭyāḥ', 'anāvṛṣṭyā'],
  'ramayana/3/10.1': ['vaidehyāḥ', 'vaidehyā'],
  'ramayana/4/52.8': ['vaidehyāḥ', 'vaidehyā'],
  'ramayana/5/15.25': ['veṇyāḥ', 'veṇyā'],
  // One person stands up, and "not seeing" is a participle.
  'ramayana/5/13.58': ['udatiṣṭhan', 'udatiṣṭhat'],
  'ramayana/6/101.45': ['udatiṣṭhan', 'udatiṣṭhat'],
  'ramayana/5/35.48': ['apaśyat', 'apaśyan'],
  // One verb, "I would wish to live".
  'ramayana/5/36.30': ['jijīviṣā iyam', 'jijīviṣeyam'],
  'ramayana/5/41.8': ['samānayet', 'sa mānayet'],
  // The double mark in the print stands for a long ā.
  'ramayana/5/1.81': ['kapinā kṛṣyamāṇāni', 'kapinā ākṛṣyamāṇāni'],
  // The exclamation, not "day".
  'ramayana/3/43.15': ['ahaḥ', 'aho'],
  // One compound.
  'ramayana/4/29.6': ['niścitā arthaḥ', 'niścita+arthaḥ'],
  'ramayana/6/35.17': ['yat kiṃcit kāriṇā', 'yatkiṃcit+kāriṇā'],
  'ramayana/6/50.42': ['bhavat prasādāt', 'bhavat+prasādāt'],
  // Two words, printed apart.
  'ramayana/1/37.20': ['trapu+sīsakam', 'trapu sīsakam'],
  'ramayana/1/41.9': ['āsamañja+kṛtārthaḥ', 'āsamañja kṛtārthaḥ'],
  'ramayana/2/14.35': ['dadhi+ghṛtam', 'dadhi ghṛtam'],
  'ramayana/2/15.7': ['dadhi+ghṛtam', 'dadhi ghṛtam'],
  'ramayana/2/92.33': ['gajakanyā+gajāḥ', 'gajakanyāḥ gajāḥ'],
  'ramayana/2/97.29': ['senā+vāsam', 'senā vāsam'],
  'ramayana/2/100.76': ['svādu+kṛtam', 'svādu kṛtam'],
  'ramayana/2/102.6': ['bahu+bhāṣitum', 'bahu bhāṣitum'],
  'ramayana/3/43.7': ['bhānumat+puruṣa', 'bhānumat puruṣa'],
  'ramayana/4/14.11': ['sugrīva+vairiṇam', 'sugrīva vairiṇam'],
  'ramayana/4/32.22': ['kapīndra+yuktam', 'kapīndra yuktam'],
  'ramayana/4/36.2': ['su+mahat+trāsam', 'su+mahat trāsam'],
  'ramayana/5/13.44': ['mālā+yaśasvinī', 'mālā yaśasvinī'],
  'ramayana/5/38.47': ['aśru+bhāṣitam', 'aśru bhāṣitam'],
  'ramayana/6/8.23': ['madhu+vāruṇīm', 'madhu vāruṇīm'],
  'ramayana/6/17.52': ['rāma+gauravāt', 'rāma gauravāt'],
  'ramayana/6/57.10': ['prahasta+vaśam', 'prahasta vaśam'],
  'ramayana/6/74.17': ['indra+mahā+vīrya+svareṇa', 'indra mahā+vīrya svareṇa'],
  'ramayana/6/83.14': ['ārya+vijita', 'ārya vijita'],
  'ramayana/6/88.64': ['laghu+citram', 'laghu citram'],
  'ramayana/6/96.21': ['carma+khaḍgam', 'carma khaḍgam'],
  'ramayana/6/111.33': ['vīra+vadhāt', 'vīra vadhāt'],
  'ramayana/6/117.14': ['brahma+satyam', 'brahma satyam'],
  'ramayana/7/36.41': ['rāma+samutthitam', 'rāma samutthitam'],
  'ramayana/7/65.25': ['svādu+haviṣyam', 'svādu haviṣyam'],
}
