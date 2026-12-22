import { t } from '../lib/labels.ts'
import type { Part } from './day'

export interface Source {
  label: string
  href: string
}

export interface Custom {
  text: string
  /** Where the custom is written down. Missing only for a tip from this app, which says so. */
  from: Source[]
}

const KANE = 'https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/en/kANe/history/v5p1/1_Vratas_and_Utsavas/05_ekAdashI'
const PADMA = 'https://www.wisdomlib.org/hinduism/book/the-padma-purana/d/doc'

/** P. V. Kane, History of Dharmaśāstra, volume 5, part 1. The page says so once, below the parts. */
const kane = (what: string, page: string): Source => ({ label: `${what} (Kane, ${page})`, href: KANE })
/** Chapters 38 to 63 of the last part tell of one Ekadashi each, and stand in order on the site. */
export const padma = (chapter: number): Source => ({ label: t`Padma Purāṇa, Uttara Khaṇḍa ${chapter}`, href: `${PADMA}${365577 + chapter}.html` })

const naradaRules: Source = { label: 'Nārada Purāṇa 1.120', href: 'https://www.wisdomlib.org/hinduism/book/narada-purana-english/d/doc1857985.html' }
const skanda: Source = { label: 'Skanda Purāṇa, Mārgaśīrṣa Māhātmya 12', href: 'https://www.wisdomlib.org/hinduism/book/the-skanda-purana/d/doc371691.html' }
const sadagopan: Source = { label: 'V. Sadagopan, a Śrī Vaiṣṇava teacher', href: 'https://www.ibiblio.org/sripedia/kbhtml/Ekadasi.html' }
const iskcon: Source = { label: 'ISKCON practice, in the Vaishnava encyclopedia', href: 'https://veda.harekrsna.cz/encyclopedia/ekadasi.htm' }
const sindhu: Source = { label: 'Dharmasindhu, a summary by Kamakoti', href: 'https://www.kamakoti.org/kamakoti/dharmasindhu/bookview.php?chapnum=5' }
const drik: Source = {
  label: 'Drik Panchang',
  href: 'https://www.drikpanchang.com/iskcon/ekadashi/saphala/saphala-ekadashi-date-parana-time.html?year=2004',
}

export const intentionSources: Source[] = [
  { label: 'Varāha Purāṇa 39.31', href: 'https://vedapath.app/te/varaha-purana/39/31' },
  { label: 'close to Nārada Purāṇa 1.23.15', href: 'https://vedapath.app/vi/narada-purana/purva-bhaga/prathama-pada/23/15' },
]
export const prayerSources: Source[] = [kane('Nārada Purāṇa 1.23.20', 'page 105')]

export const customs: Record<Part, Custom[]> = {
  before: [
    {
      text: 'Many eat one meal only on this day. Some books put it at midday. Others put it late in the day, while there is still light.',
      from: [kane('Dharmasindhu', 'page 107'), padma(38), skanda],
    },
    {
      text: 'The meal is simple. Lists of what to leave out differ. Meat, honey, chickpeas and red lentils are often on them.',
      from: [kane('Dharmasindhu', 'page 107'), naradaRules],
    },
    { text: 'Look up when the fast can be broken, so that the morning after is not a rush. The time is in the last part of this guide.', from: [] },
  ],
  morning: [
    { text: 'Bathe, then make the intention before the day begins. Some hold water in the hand and face east.', from: [sindhu, kane('Nārada Purāṇa', 'pages 105 to 108')] },
    { text: 'Worship Viṣṇu in the way your home does, such as with a lamp, flowers, incense and tulasī.', from: [kane('Nārada Purāṇa', 'pages 104 to 105'), padma(54)] },
  ],
  day: [
    {
      text: 'Reciting the Viṣṇu Sahasranāma once is suggested to those who cannot do everything else.',
      from: [sadagopan],
    },
    { text: 'Hearing counts too. The closing verses of the Sahasranāma name both the one who recites it and the one who hears it.', from: [{ label: 'verse 2 of its closing section', href: '#/read/vsn-phalashruti-2' }] },
    {
      text: 'How people fast differs. Some take nothing, some only water, some milk and fruit, and some one meal. The older books allow the lighter ways to those who cannot fast fully.',
      from: [kane('Vāyu Purāṇa and Baudhāyana', 'pages 99 to 100'), sadagopan],
    },
    { text: 'In ISKCON, grains and beans are left out for the day.', from: [iskcon] },
    { text: 'Sleeping in the daytime, gambling, anger and lying are said to spoil the day.', from: [kane('Devala, Hārīta and others', 'page 116'), naradaRules] },
  ],
  night: [
    {
      text: 'Some stay awake through the night with songs, praise and stories of Viṣṇu, on their own or with others.',
      from: [kane('Nārada Purāṇa', 'page 105'), padma(37)],
    },
    { text: 'The story of this Ekadashi is at the end of this guide. You could read it aloud together.', from: [] },
  ],
  after: [
    { text: 'The fast is broken on the twelfth lunar day, usually in the morning, and before that lunar day ends.', from: [kane('Devala and the Kūrma Purāṇa', 'pages 120 to 121')] },
    { text: 'Many wait until the first quarter of the twelfth lunar day is over. That quarter is called Hari Vāsara. When it ends late, so does the wait.', from: [drik, iskcon] },
    { text: 'Bathe, worship, offer the fast to Viṣṇu with the prayer below, and then eat.', from: [kane('Nārada Purāṇa', 'page 105')] },
    { text: 'Guests are fed first, and the meal is shared with family.', from: [kane('Nārada Purāṇa', 'page 105'), sadagopan] },
    { text: 'In Tamil Śrī Vaiṣṇava homes, agathi greens and gooseberry pachadi come first.', from: [sadagopan] },
  ],
}
