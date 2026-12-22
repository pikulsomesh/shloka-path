import { findVerse } from '../lib/text'
import type { FestivalId } from './festivals'

export interface Suggestion {
  label: string
  href: string
}

interface About {
  title: string
  /** What the day marks, in one or two sentences. */
  marks: string
  /** Where calendars or traditions differ, besides the Smarta and Vaishnava days. */
  differs?: string
  read: Suggestion[]
}

const fullReading: Suggestion = { label: 'The full reading of the thousand names', href: '#/ekadashi/read' }

/** A verse to open, with the number of a name in it. */
const verse = (label: string, id: string, name?: number): Suggestion => ({ label, href: `#/read/${id}${name ? `/${name}` : ''}` })

export const about: Record<FestivalId, About> = {
  'bhishma-ashtami': {
    title: 'Bhīṣma Aṣṭamī',
    marks: 'Remembers the day Bhīṣma left his body. It was Bhīṣma who, on the bed of arrows, taught Yudhiṣṭhira the thousand names.',
    differs: 'The Vaishnava temple calendars we compared do not list this day.',
    read: [fullReading],
  },
  'bhishma-ekadashi': {
    title: 'Bhīṣma Ekādaśī',
    marks: 'Many keep this as the day Bhīṣma taught the thousand names, and call it Viṣṇu Sahasranāma Jayantī. It is the same day as Jayā Ekādaśī.',
    differs: 'ISKCON Houston’s calendar calls it Bhaimī Ekādaśī and does not mention the thousand names.',
    read: [fullReading],
  },
  'rama-navami': {
    title: 'Śrī Rāma Navamī',
    marks: 'The birth of Rāma, on the ninth day of the bright half of Caitra.',
    read: [
      verse('Āpaduddhāraka Śrī Rāma Stotram', 'apaduddharaka-rama-1'),
      verse('Rāma among the thousand names, in verse 43', 'vsn-names-43', 394),
    ],
  },
  'narasimha-jayanti': {
    title: 'Śrī Narasiṃha Jayantī',
    marks: 'The appearance of Narasiṃha, the man-lion, who came at dusk to protect Prahlāda.',
    read: [fullReading, verse('Nārasiṃhavapuḥ, “in the form of the man-lion”, in verse 3', 'vsn-names-3', 21)],
  },
  janmashtami: {
    title: 'Śrī Kṛṣṇa Janmāṣṭamī',
    marks: 'The birth of Kṛṣṇa at midnight, on the eighth day of the dark half of the month.',
    differs: 'Many Śrī Vaiṣṇava temples also go by the star Rohiṇī or the solar month, and may keep Śrī Jayantī on another day, sometimes weeks away. We do not calculate that day.',
    read: [
      verse('Bhagavad Gītā, chapter 15', 'gita-15-1'),
      verse('Devakīnandanaḥ, “the son of Devakī”, in verse 106', 'vsn-names-106', 989),
      fullReading,
    ],
  },
  'vamana-jayanti': {
    title: 'Śrī Vāmana Jayantī',
    marks: 'The appearance of Vāmana, the young student who asked King Bali for three steps of land and covered the worlds.',
    differs: 'Some calendars also look at the star Śravaṇa, which we do not.',
    read: [fullReading, verse('Vāmanaḥ among the thousand names, in verse 17', 'vsn-names-17', 152)],
  },
  'gita-jayanti': {
    title: 'Gītā Jayantī',
    marks: 'The day Kṛṣṇa is held to have spoken the Bhagavad Gītā to Arjuna. It is the same day as Mokṣadā Ekādaśī.',
    read: [verse('Bhagavad Gītā, chapter 12', 'gita-12-1'), verse('Bhagavad Gītā, chapter 15', 'gita-15-1'), fullReading],
  },
  'vaikuntha-ekadashi': {
    title: 'Vaikuṇṭha Ekādaśī',
    marks: 'The bright Ekādaśī while the sun is in Dhanu, from mid-December to mid-January. Viṣṇu temples open the Vaikuṇṭha gate, and many people fast and recite the thousand names.',
    differs: 'It goes by the sun’s month, so a calendar year can have none, or two.',
    read: [fullReading, verse('Śrī Veṅkaṭeśa Suprabhātam', 'venkatesha-suprabhatam-1')],
  },
  'ramanuja-jayanti': {
    title: 'Śrī Rāmānuja Jayantī',
    marks: 'The birth of Rāmānuja, the great teacher of the Śrī Vaiṣṇavas, who wrote a commentary on the Bhagavad Gītā. It is the day of the star Ārdrā (Tiruvātirai) in the Tamil month of Chithirai, from mid-April to mid-May.',
    read: [verse('Bhagavad Gītā, chapter 12', 'gita-12-1'), verse('Bhagavad Gītā, chapter 15', 'gita-15-1'), fullReading],
  },
  nammalvar: {
    title: 'Nammāḻvār’s birth star',
    marks: 'The birth of Nammāḻvār, held to be the foremost of the Āḻvārs, the Tamil poets who sang of Viṣṇu. It is the day of the star Viśākha in the Tamil month of Vaikāsi, from mid-May to mid-June.',
    differs: 'The same day is Vaikāsi Viśākham in the temples of Murugan.',
    read: [fullReading],
  },
  'andal-jayanti': {
    title: 'Āṇḍāl Jayantī (Āḍi Pūram)',
    marks: 'The birth of Āṇḍāl, the poet who sang the Tiruppāvai in Tamil, and the one woman among the Āḻvārs. It is the day of the star Pūram (Pūrva Phalgunī) in the Tamil month of Āḍi, from mid-July to mid-August.',
    read: [fullReading, verse('Govindaḥ among the thousand names, in verse 20', 'vsn-names-20', 187)],
  },
}

/** What to read, without texts that this copy of the app does not have. */
export const readings = (id: FestivalId): Suggestion[] =>
  about[id].read.filter(({ href }) => !href.startsWith('#/read/') || findVerse(href.split('/')[2]!))
