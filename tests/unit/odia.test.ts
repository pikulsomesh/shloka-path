import { expect, test } from 'vitest'
import { odiaToDevanagari, odiaToRoman, tidyOdia } from '../../app/lib/odia'

test('writes Odia lines in Roman', () => {
  expect(odiaToRoman('ନମସ୍ତେ କମଳା ମାଗୋ ସାଗର ଦୁଲ୍ଲଣୀ ।')).toBe('namaste kamaḷā māgo sāgara dullaṇī ।')
  expect(odiaToRoman('ବୁଢ଼ୀ ଓଡ଼ିଆଣୀ')).toBe('buṛhī oṛiāṇī')
  expect(odiaToRoman('ହୁଅଇ ହୃଦୟ ଦ୍ୱାର ତହିଁ ୧୨')).toBe('huaï hr̥daẏa dvāra tahim̐ 12')
  expect(odiaToRoman('ବଇକୁଣ୍ଠ ବୈକୁଣ୍ଠ')).toBe('baïkuṇṭha baikuṇṭha')
})

test('writes Odia lines in Devanagari', () => {
  expect(odiaToDevanagari('ବିଷ୍ଣୁଙ୍କ ଘରଣୀ')).toBe('बिष्णुङ्क घरणी')
  expect(odiaToDevanagari('କମଳା ହୃଦୟ ଦ୍ୱାର ଉଡ଼ାଇ ୧୨ ।')).toBe('कमळा हृदय द्वार उड़ाइ १२ ।'.normalize('NFC'))
})

test('drops joiners that change nothing, and keeps one that holds letters apart', () => {
  expect(tidyOdia('କ\u200cହି  ବୋଲି')).toBe('କହି ବୋଲି')
  expect(tidyOdia('ତାମ୍\u200cବୁଳ')).toBe('ତାମ୍\u200cବୁଳ')
})
