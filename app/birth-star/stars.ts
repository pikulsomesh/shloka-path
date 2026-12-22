import { t } from '../lib/labels'

export interface Star {
  name: string
  /** Plain spelling, then the Tamil name where that is different. */
  also: string
}

/** The 27 stars in order, starting where the circle starts. */
export const stars: Star[] = [
  ['Aśvinī', 'Ashwini, Aswini'], ['Bharaṇī', 'Bharani'], ['Kṛttikā', 'Krittika, Karthigai'], ['Rohiṇī', 'Rohini'],
  ['Mṛgaśīrṣa', 'Mrigashira, Mirugasirisham'], ['Ārdrā', 'Ardra, Thiruvathirai'], ['Punarvasu', 'Punarpoosam'], ['Puṣya', 'Pushya, Poosam'],
  ['Āśleṣā', 'Ashlesha, Ayilyam'], ['Maghā', 'Magha, Magam'], ['Pūrva Phalgunī', 'Purva Phalguni, Pooram'],
  ['Uttara Phalgunī', 'Uttara Phalguni, Uthiram'], ['Hasta', 'Hastham'], ['Citrā', 'Chitra, Chithirai'], ['Svātī', 'Swati'],
  ['Viśākhā', 'Vishakha, Visakam'], ['Anurādhā', 'Anuradha, Anusham'], ['Jyeṣṭhā', 'Jyeshtha, Kettai'], ['Mūla', 'Mula, Moolam'],
  ['Pūrvāṣāḍhā', 'Purva Ashadha, Pooradam'], ['Uttarāṣāḍhā', 'Uttara Ashadha, Uthiradam'], ['Śravaṇa', 'Shravana, Thiruvonam'],
  ['Dhaniṣṭhā', 'Dhanishta, Avittam'], ['Śatabhiṣā', 'Shatabhisha, Sadayam'], ['Pūrva Bhādrapadā', 'Purva Bhadrapada, Poorattathi'],
  ['Uttara Bhādrapadā', 'Uttara Bhadrapada, Uthirattathi'], ['Revatī', 'Revati'],
].map(([name, also]) => ({ name: name!, also: also! }))

const QUARTERS = ['first quarter', 'second quarter', 'third quarter', 'fourth quarter']

export const starOf = (quarter: number): number => Math.floor(quarter / 4)
export const starName = (quarter: number): string => t(stars[starOf(quarter)]!.name)
export const quarterName = (quarter: number): string => t(QUARTERS[quarter % 4]!)
export const fullName = (quarter: number): string => `${starName(quarter)}, ${quarterName(quarter)}`

/** The 107 name verses in order, then the vanamālī verse. The custom is explained in docs/birth-star.md. */
export const verseFor = (quarter: number): string => (quarter < 107 ? `vsn-names-${quarter + 1}` : 'vsn-vanamali-1')
