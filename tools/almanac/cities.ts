// Writes the list of cities that the app searches:
//   node tools/almanac/cities.ts cities15000.txt
// The table comes from https://download.geonames.org/export/dump/ (GeoNames, CC BY 4.0).
import { readFileSync, writeFileSync } from 'node:fs'

/** The smallest town listed. Lower where more readers are likely to live. */
const SMALLEST: Record<string, number> = {
  IN: 15_000, NP: 15_000, LK: 15_000, BT: 15_000, MU: 15_000, FJ: 15_000, TT: 15_000, GY: 15_000, SR: 15_000,
  US: 30_000, CA: 30_000, GB: 30_000, AU: 30_000, NZ: 30_000, SG: 30_000, MY: 30_000, AE: 30_000, ZA: 30_000, BD: 30_000,
}
const ELSEWHERE = 100_000
/** Further from the equator than this, the sun does not rise and set on every day of the year. */
const FURTHEST = 65.5

const REGIONS: Record<string, Record<string, string>> = {
  IN: {
    '01': 'Andaman and Nicobar', '02': 'Andhra Pradesh', '03': 'Assam', '05': 'Chandigarh', '07': 'Delhi', '09': 'Gujarat', '10': 'Haryana',
    '11': 'Himachal Pradesh', '12': 'Jammu and Kashmir', '13': 'Kerala', '14': 'Lakshadweep', '16': 'Maharashtra', '17': 'Manipur',
    '18': 'Meghalaya', '19': 'Karnataka', '20': 'Nagaland', '21': 'Odisha', '22': 'Puducherry', '23': 'Punjab', '24': 'Rajasthan',
    '25': 'Tamil Nadu', '26': 'Tripura', '28': 'West Bengal', '29': 'Sikkim', '30': 'Arunachal Pradesh', '31': 'Mizoram', '33': 'Goa',
    '34': 'Bihar', '35': 'Madhya Pradesh', '36': 'Uttar Pradesh', '37': 'Chhattisgarh', '38': 'Jharkhand', '39': 'Uttarakhand',
    '40': 'Telangana', '41': 'Ladakh', '52': 'Dadra and Nagar Haveli and Daman and Diu',
  },
  CA: {
    '01': 'Alberta', '02': 'British Columbia', '03': 'Manitoba', '04': 'New Brunswick', '05': 'Newfoundland and Labrador', '07': 'Nova Scotia',
    '08': 'Ontario', '09': 'Prince Edward Island', '10': 'Quebec', '11': 'Saskatchewan', '12': 'Yukon', '13': 'Northwest Territories',
  },
  AU: {
    '01': 'Australian Capital Territory', '02': 'New South Wales', '03': 'Northern Territory', '04': 'Queensland', '05': 'South Australia',
    '06': 'Tasmania', '07': 'Victoria', '08': 'Western Australia',
  },
  GB: { ENG: 'England', SCT: 'Scotland', WLS: 'Wales', NIR: 'Northern Ireland' },
}

/** Other names that people use, by the name in the table. */
const ALSO: Record<string, string> = {
  Mumbai: 'Bombay', Kolkata: 'Calcutta', Chennai: 'Madras', Bengaluru: 'Bangalore', Varanasi: 'Kashi Banaras Benares', Allahabad: 'Prayagraj Prayag',
  Vadodara: 'Baroda', Thiruvananthapuram: 'Trivandrum', Cochin: 'Kochi Ernakulam', Puducherry: 'Pondicherry', Pune: 'Poona', Mysore: 'Mysuru',
  Visakhapatnam: 'Vizag', Gurgaon: 'Gurugram', Kozhikode: 'Calicut', Tiruchirappalli: 'Trichy Srirangam', Tanjore: 'Thanjavur', Thrissur: 'Trichur',
  Navadwip: 'Mayapur Nabadwip', Fyzabad: 'Ayodhya Faizabad', Mangalore: 'Mangaluru', Belgaum: 'Belagavi', Shimoga: 'Shivamogga', Hubli: 'Hubballi',
  Kanchipuram: 'Kanchi', Guwahati: 'Gauhati', Bhubaneshwar: 'Bhubaneswar', Haora: 'Howrah', Raurkela: 'Rourkela', Kanniyakumari: 'Kanyakumari',
  Ahmadnagar: 'Ahmednagar Ahilyanagar', Gulbarga: 'Kalaburagi', Bellary: 'Ballari', Brahmapur: 'Berhampur', Bijapur: 'Vijayapura', Tumkur: 'Tumakuru',
  Hospet: 'Hosapete Hampi', 'Dehra Dun': 'Dehradun', Rajahmundry: 'Rajamahendravaram', Ooty: 'Udhagamandalam', Barddhaman: 'Burdwan Bardhaman',
  Saugor: 'Sagar', Monghyr: 'Munger', Vrindavan: 'Brindavan Vrindaban', Thoothukudi: 'Tuticorin', Alappuzha: 'Alleppey', Kollam: 'Quilon',
  Nashik: 'Nasik', 'New York City': 'NYC',
}

interface Row { name: string; plain: string; region: string; country: string; latitude: number; longitude: number; zone: string; people: number }

const rows = readFileSync(process.argv[2]!, 'utf8').split('\n').filter(Boolean).map((line): Row & { kind: string } => {
  const cell = line.split('\t')
  const country = cell[8]!
  const area = cell[10]!
  return {
    // Indian towns are written the usual way, without marks over the letters.
    name: country === 'IN' ? cell[2]! : cell[1]!, plain: cell[2]!, country, region: country === 'US' ? area : (REGIONS[country]?.[area] ?? ''),
    latitude: Number(cell[4]), longitude: Number(cell[5]), zone: cell[17]!, people: Number(cell[14]), kind: cell[7]!,
  }
})

const chosen = new Map<string, Row>()
for (const row of rows.sort((a, b) => b.people - a.people)) {
  const { kind, people, country, latitude } = row
  if (Math.abs(latitude) > FURTHEST) continue
  // PPLX is a part of a city.
  if (kind !== 'PPLC' && (kind === 'PPLX' || people < (SMALLEST[country] ?? ELSEWHERE))) continue
  // Two places that would look the same in the list: only the larger is kept.
  const label = `${row.plain}|${row.region}|${country}`
  if (!chosen.has(label)) chosen.set(label, row)
}

const zones = [...new Set([...chosen.values()].map(({ zone }) => zone))].sort()
const cities = [...chosen.values()].map(({ name, plain, region, country, latitude, longitude, zone }) =>
  [name, region, country, latitude.toFixed(2), longitude.toFixed(2), zones.indexOf(zone), ALSO[plain] ?? ''].join('|').replace(/\|$/, ''),
)
const out = new URL('../../content/places/cities.json', import.meta.url)
writeFileSync(out, `{\n"zones": ${JSON.stringify(zones)},\n"cities": [\n${cities.map((city) => JSON.stringify(city)).join(',\n')}\n]\n}\n`)
console.log(`${cities.length} cities. Other names not used: ${Object.keys(ALSO).filter((name) => ![...chosen.values()].some(({ plain }) => plain === name)).join(', ') || 'none'}`)
