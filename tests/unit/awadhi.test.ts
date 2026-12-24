import { expect, test } from 'vitest'
import { awadhiToRoman, writeAwadhi } from '../../app/lib/awadhi'

test.for([
  ['बंदउँ गुरु पद पदुम परागा।', 'bandaü̃ guru pada paduma parāgā।'],
  ['कहइ न भयऊ', 'kahaï na bhayaū'],
  ['बड़े भाग उर आवइ जासू', 'baṙe bhāga ura āvaï jāsū'],
  ['चढ़ाइ चढ़े', 'caṙhāi caṙhe'],
  ['जय हनुमान ज्ञान गुन सागर', 'jaya hanumāna jñāna guna sāgara'],
  ['मोहिं नहिं संसय हंस कृपा', 'mohĩ nahĩ saṃsaya haṃsa kṛpā'],
  ['कंचन कुंडल पंकज', 'kañcana kuṇḍala paṅkaja'],
  ['मैं और', 'maĩ aura'],
])('%s in Roman letters', ([line, roman]) => {
  expect(awadhiToRoman(line!)).toBe(roman!.normalize('NFC'))
})

test('Devanagari is left exactly as printed, and other scripts keep the vowels apart', () => {
  expect(writeAwadhi('बंदउँ बड़ डर', 'devanagari')).toBe('बंदउँ बड़ डर')
  expect(writeAwadhi('कहउ बड़ डर', 'bengali')).toBe('কহউ বড় ডর'.normalize('NFD'))
  expect(writeAwadhi('कहउ बड़ डर', 'odia')).toBe('କହଉ ବଡ଼ ଡର'.normalize('NFD'))
  expect(writeAwadhi('कहउ', 'telugu')).toBe('కహఉ')
  expect(writeAwadhi('कहउ', 'tamil')).toContain('உ')
})
