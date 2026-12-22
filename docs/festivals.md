# Festival days

For any city but Dallas, the days are worked out on the device for this year and the next two, by `app/festivals/calculate.ts`. `content/festivals/dallas.json` holds eleven festivals in Dallas from 2026 to 2040. `node tools/festivals/write.ts` makes it, and a test fails if the file and the calculation disagree. The sun, moon, sunrise and Ekadashi days come from the same code as the [Ekadashi dates](ekadashi.md).

## How a day is found

A festival belongs to a lunar day (tithi) of a lunar month, counted from new moon to new moon. Extra months are skipped. The day kept is the one on which the tithi covers a certain moment.

| Festival | Lunar day | Smarta: tithi at | Vaishnava: tithi at |
|---|---|---|---|
| Bhīṣma Aṣṭamī | Māgha, bright 8 | midday | not listed |
| Rāma Navamī | Caitra, bright 9 | midday | sunrise |
| Narasiṃha Jayantī | Vaiśākha, bright 14 | sunset | sunrise |
| Janmāṣṭamī | Śrāvaṇa, dark 8 | midnight | sunrise |
| Vāmana Jayantī | Bhādrapada, bright 12 | midday | sunrise |
| Bhīṣma Ekādaśī | Jayā Ekādaśī | its fasting days | its fasting days |
| Gītā Jayantī | Mokṣadā Ekādaśī | its fasting days | its fasting days |
| Vaikuṇṭha Ekādaśī | The bright Ekādaśī while the sun is in Dhanu | its fasting days | its fasting days |

For the Smarta day of Janmāṣṭamī, sunrise decides when neither midnight surely holds the tithi. Published rules give midnight first and sunrise among the later tests. In Mumbai in 2026 this gives September 4, as the published calendar does.

Midday is the third of five equal parts of the daylight. Midnight is the eighth of fifteen equal parts of the night. "Vaishnava" here means the ISKCON practice, the only Vaishnava calendars for Texas that we could read.

### Days that go by a star

Three birth days of Śrī Vaiṣṇava saints go by the moon's star (nakṣatra) in a month of the sun, not by a lunar day.

| Festival | Star | Solar month |
|---|---|---|
| Śrī Rāmānuja Jayantī | Ārdrā (Tiruvātirai) | Meṣa (Chithirai) |
| Nammāḻvār's birth star | Viśākha | Vṛṣabha (Vaikāsi) |
| Āṇḍāl Jayantī | Pūrva Phalgunī (Pūram) | Karka (Āḍi) |

- The day kept is the one at whose sunrise the moon is in the star, and the sun in the month. The star uses the Lahiri ayanāṃśa, as [the birth star](birth-star.md) does.
- If the star comes twice in the month, the later day is kept. Published calendars do so in every such year we compared: 2022, 2024, 2026 and 2030.
- If the star holds no sunrise at all, the day in which it begins is kept. This rests on one published case, Vaikāsi Viśākham in Delhi in 2021.
- If it holds two sunrises, or 5 minutes would change the answer, both days are given.
- If the later day is the one on which the sun leaves the month, the year is left out, because calendars begin a solar month by different rules. In Dallas this happens in 2038 (Nammāḻvār) and 2040 (Rāmānuja).

## What it was checked against

Read on 2026-12-22. The lists are in `tests/unit/festivals/published.ts`.

| Calendar | Result |
|---|---|
| ISKCON Houston, 2025 to 2027, calculated here for Houston | All 16 days agree |
| [Haindavam for Dallas](https://haindavam.org/festivals/festival_calendar/dallas), Smarta 2026 | 5 of 6 agree. For Vāmana Jayantī it gives September 22, and we give September 22 or 23 |
| The same site for London, Mumbai and Melbourne, 2026 | All 18 days agree |
| [mypanchang for Dallas](https://www.mypanchang.com/ramanavami.php?locid=4684888), Rāma Navamī 2027 and 2028 | Both agree |
| [Wikipedia, Vaikuṇṭha Ekādaśī](https://en.wikipedia.org/wiki/Vaikuntha_Ekadashi) | December 20, 2026 and January 8, 2028 agree, with none in 2027 |

For the days that go by a star, also read on 2026-12-22 (`byStar` in the same file). All of these agree:

| Calendar | Days |
|---|---|
| [Prokerala, Āḍi Pūram for Ujjain](https://www.prokerala.com/festivals/aadi-pooram.html) | 10, every year from 2020 to 2029 |
| [Drik Panchang, Rāmānuja Jayantī](https://www.drikpanchang.com/hindu-saints/ramanuja/ramanuja-jayanti.html) for Delhi and Fairfield, two of them quoted by other sites | 7, between 2020 and 2029 |
| [Drik Panchang, Tamil calendar](https://www.drikpanchang.com/tamil/tamil-calendar.html) and festival pages for Lancaster, California | 10, between 2021 and 2030 |
| [DNA](https://www.dnaindia.com/lifestyle/report-vaikasi-visakam-2021-date-time-significance-and-why-it-is-celebrated-by-tamilians-across-the-world-2891782) and [HinduTone](https://hindutone.com/festivals/vaikasi-visakam-2027/) for India, HinduTone for New York | 4, in 2021 and 2027 |
| Haindavam for Dallas, London, Mumbai and Melbourne, 2026 | 12 |
| [Gurudeva.org](https://minimela.org/wp-content/uploads/panchangam/2027-2028/usa/houston_tx.pdf) for Houston, Mobile and San Diego, Vaikāsi Viśākham | 3, in 2026 and 2027 |

One list differs. The [temple in Bridgewater, New Jersey](https://www.venkateswaratemple.org/flyer/2026_27_EnglishPanchangamFinal.pdf) gives Rāmānuja Jayantī on April 21, 2026, a day before the others. It gives no reason.

Later years rest on the same rules, but no published calendar was found to compare them with. Bhīṣma Aṣṭamī was compared for one year only.

## What is uncertain

- **Two possible days.** When the tithi covers the moment on both days or on neither, or when 5 minutes would change the answer, authorities use further rules that we could not confirm. The app then gives both days. In a sample of 55 cities from 2026 to 2028 this was about 1 festival in 12.
- **Śrī Vaiṣṇava temples.** For Janmāṣṭamī, Narasiṃha Jayantī and others, many go by the solar month or by a star. Their day can be weeks away. We do not calculate these, and the app says so for Janmāṣṭamī.
- **Vāmana Jayantī.** Some calendars also look at the star Śravaṇa. We do not.
- **Vaikuṇṭha Ekādaśī.** It is left out when the sun changes sign within a day of it, as in December 2029.

## Left out

- **Varāha Jayantī.** The two calendars we read are more than seven months apart: January 29 and September 13 in 2026.
- **Hanumān Jayantī.** One calendar alone lists three days for different regions, in April, May and December.

- **Śrī Jayantī.** Śrī Vaiṣṇavas keep the birth of Kṛṣṇa by different rules. [One account](https://ramanuja.org/sv/bhakti/archives/aug2001/0207.html) describes a tradition that looks for Rohiṇī at sunrise in the solar month, untouched by the star before it, and another in which any meeting of Rohiṇī and the eighth lunar day counts, in any month. It adds that the second has 12 more cases, which it does not list. [Another](https://ibiblio.org/sripedia/srirangasri/archives/sep06/msg00059.html) gives different days for the two in 2006. We found no published dates for a run of years to test a rule against.
- **The first day of Dhanurmāsa.** The sun enters Dhanu at a known moment, but calendars differ on which day is then the first. [HinduTone](https://hindutone.com/festivals/dhanurmasam-2026-usa-dates-tiruppavai-city-wise/) says so and gives no rule.
- **Kārttikai Dīpam and Onam.** They go by a star too. For Dīpam in Dallas in 2026 the star at sunrise gives a day later than the published one, so it follows another rule. For Onam we compared one year only.

The descriptions and the choice of readings were written by Claude and are not checked by a person yet.
