# Festival days

For any city but Dallas, the days are worked out on the device for this year and the next two, by `app/festivals/calculate.ts`. `content/festivals/dallas.json` holds eight festivals in Dallas from 2026 to 2040. `node tools/festivals/write.ts` makes it, and a test fails if the file and the calculation disagree. The sun, moon, sunrise and Ekadashi days come from the same code as the [Ekadashi dates](ekadashi.md).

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

## What it was checked against

Read on 2026-12-22. The lists are in `tests/unit/festivals/published.ts`.

| Calendar | Result |
|---|---|
| ISKCON Houston, 2025 to 2027, calculated here for Houston | All 16 days agree |
| [Haindavam for Dallas](https://haindavam.org/festivals/festival_calendar/dallas), Smarta 2026 | 5 of 6 agree. For Vāmana Jayantī it gives September 22, and we give September 22 or 23 |
| The same site for London, Mumbai and Melbourne, 2026 | All 18 days agree |
| [mypanchang for Dallas](https://www.mypanchang.com/ramanavami.php?locid=4684888), Rāma Navamī 2027 and 2028 | Both agree |
| [Wikipedia, Vaikuṇṭha Ekādaśī](https://en.wikipedia.org/wiki/Vaikuntha_Ekadashi) | December 20, 2026 and January 8, 2028 agree, with none in 2027 |

Later years rest on the same rules, but no published calendar was found to compare them with. Bhīṣma Aṣṭamī was compared for one year only.

## What is uncertain

- **Two possible days.** When the tithi covers the moment on both days or on neither, or when 5 minutes would change the answer, authorities use further rules that we could not confirm. The app then gives both days. In a sample of 55 cities from 2026 to 2028 this was about 1 festival in 12.
- **Śrī Vaiṣṇava temples.** For Janmāṣṭamī, Narasiṃha Jayantī and others, many go by the solar month or by a star, such as Rohiṇī for Śrī Jayantī. Their day can be weeks away. We do not calculate these, and the app says so for Janmāṣṭamī.
- **Vāmana Jayantī.** Some calendars also look at the star Śravaṇa. We do not.
- **Vaikuṇṭha Ekādaśī.** It is left out when the sun changes sign within a day of it, as in December 2029.

## Left out

- **Varāha Jayantī.** The two calendars we read are more than seven months apart: January 29 and September 13 in 2026.
- **Hanumān Jayantī.** One calendar alone lists three days for different regions, in April, May and December.

The descriptions and the choice of readings were written by Claude and are not checked by a person yet.
