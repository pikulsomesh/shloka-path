import { expect, test } from 'vitest'
import { joinWords, skeleton } from '../../tools/books/join-words'
import { readPage } from '../../tools/books/ramayana'

test.for([
  ['tataḥ bhūta upasṛṣṭā iva vepamānā', 'tato bhūtopasṛṣṭeva vepamānā'],
  ['kṣaṇam api atra jīvitum', 'kṣaṇam apyatra jīvitum'],
  ['yasya āryaḥ anumate gataḥ', 'yasyāryo ’numate gataḥ'],
  ['tat tat abruvan', 'tat tad abruvan'],
  ['sa eko mṛṣṭam aśnātu', 'sa eko mṛṣṭam aśnātu'],
  ['mātaraḥ ca pitṛm ca', 'mātaraś ca pitṛṃ ca'],
])('joins "%s"', ([apart, joined]) => {
  expect(joinWords(apart!)).toBe(joined)
})

test('a skeleton does not see spaces, nasals or common slips', () => {
  expect(skeleton('saṃtāpaṃ gacchati')).toBe(skeleton('santāpam gaccati'))
})

test('a page gives its verses, without the heading and with the closing line as prose', () => {
  const page = `{{header}}
<poem>
'''श्रीमद्वाल्मीकियरामायणे बालकाण्डे द्वितीयः सर्गः ॥१-२॥'''

नारदस्य तु तद्वाक्यं श्रुत्वा वाक्यविशारदः ।
पूजयामास धर्मात्मा सहशिष्यो महामुनिम् ॥१-२-१॥

उदारवृत्तार्थपदैर्मनोरमै-
::स्तदास्य रामस्य चकार कीर्तिमान् ।
समाक्षरैः श्लोकशतैर्यशस्विनो
::यशस्करं काव्यमुदारदर्शनः ॥१-२-२॥

'''इत्यार्षे श्रीमद्रामायणे वाल्मीकीये आदिकाव्ये बालकाण्डे द्वितीयः सर्गः ॥१-२॥'''
</poem>
==स्रोतः==
पाठकौ`
  expect(readPage(page).verses).toEqual([
    { number: '1', lines: ['nāradasya tu tadvākyaṃ śrutvā vākyaviśāradaḥ', 'pūjayāmāsa dharmātmā sahaśiṣyo mahāmunim'] },
    { number: '2', lines: ['udāravṛttārthapadairmanoramaistadāsya rāmasya cakāra kīrtimān', 'samākṣaraiḥ ślokaśatairyaśasvino yaśaskaraṃ kāvyamudāradarśanaḥ'] },
    { prose: true, lines: ['ityārṣe śrīmadrāmāyaṇe vālmīkīye ādikāvye bālakāṇḍe dvitīyaḥ sargaḥ'] },
  ])
})
