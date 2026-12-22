# Ekadashi dates

`content/ekadashi/dallas.json` holds every Ekadashi in Dallas from 2026 to 2040. `node tools/ekadashi/write.ts` makes it, and a test fails if the file and the calculation disagree.

## How a date is found

Positions of the sun and moon come from [Astronomy Engine](https://github.com/cosinekitty/astronomy). A lunar day (tithi) is 12 degrees of distance between them, and Ekadashi is the eleventh in each half of the month. Sunrise is when the upper edge of the sun appears in Dallas on a level horizon, allowing for refraction. The last part of the night (arunodaya) is the 96 minutes before it.

| Situation | Smarta | Vaishnava |
|---|---|---|
| Ekadashi at one sunrise, already begun 96 minutes before it | That day | That day |
| Ekadashi begins less than 96 minutes before sunrise | That day | Next day |
| Ekadashi at two sunrises | First day | Second day |
| Ekadashi at no sunrise | Day it begins | Next day |
| Dvadashi at the two following sunrises | Ekadashi day | Next day |
| Dvadashi over before the following sunrise | Day before | Ekadashi day |

Names follow the lunar month from new moon to new moon, using the Lahiri ayanamsa to find an extra month.

## When to break the fast

The fast is broken on the next day, after sunrise. The first quarter of Dvadashi (Hari Vasara) must be over, and if Dvadashi lasts past sunrise, the fast is broken before it ends.

| | Time given |
|---|---|
| Vaishnava | Within the first third of the daylight |
| Smarta | Within the first fifth of the daylight. If the quarter of Dvadashi ends too late for that, within the fourth fifth, because midday is avoided |
| Either, when no such time is at least 10 minutes long | From sunrise or the end of the quarter, whichever is later, to sunset or the end of Dvadashi, whichever is first. When Dvadashi ends just after sunrise this is only a few minutes |

## What it was checked against

Read on 2026-12-21. The lists are in `tests/unit/ekadashi/published.ts`.

| Calendar | Result |
|---|---|
| ISKCON Houston, 2025 and 2026, calculated here for Houston | All 49 dates agree |
| [Haindavam for Dallas](https://haindavam.org/festivals/ekadashis/dallas), Smarta 2026 | All 24 agree |
| The same page, Vaishnava 2026 | 23 of 24 agree. For Āmalakī it gives February 28 and we give February 27, as does the Houston temple |

| Times to break the fast: ISKCON Houston, 2025 and 2026, calculated here for Houston | All 49 agree to within 2 minutes |
| Times to break the fast: [HinduTone for Dallas](https://hindutone.com/festivals/ekadashi-vrat-guide-dates-rules-significance/), Smarta, November 2026 to January 2027 | All 6 agree to within 2 minutes |

No ISKCON Dallas calendar was found, and Drik Panchang's Dallas pages could not be opened.

## What is uncertain

- **Dvadashi over before the following sunrise, Smarta day.** Authorities differ. We use the day before, so that the fast can be broken within Dvadashi. The Dallas calendar does the same for December 19, 2026. A calendar that only looks at sunrise gives the next day. This affects about one Ekadashi in twenty.
- **Ekadashi at two sunrises, Smarta day.** We give the first day, which is the usual advice for householders. Some texts give the second day to everyone.
- **Late times to break the fast.** The last row of that table is our own choice, as no source was found for it. For Vaishnavas it is used five times before 2041, first on January 3, 2027. The 10-minute limit is our choice too.
- **Special Vaishnava days.** Some Vaishnava calendars also move the fast for a lengthened full or new moon day, or for certain stars on Dvadashi. We do not calculate these, so a temple calendar may differ now and then.
- **Dates that rest on a few minutes.** If moving sunrise by 5 minutes would change the day, the app says so. There are two before 2041.
- **Other cities.** The dates are for Dallas only. They can be a day different elsewhere.

## The guide for the day

`app/ekadashi-day/` holds the guide. `customs.ts` lists each custom with its source, `content/ekadashi/stories.json` has a short retelling for each Ekadashi, and `content/ekadashi/day-verses.json` has the two verses to recite.

- Claude wrote it on 2026-12-22 and no person has checked it. The page says so.
- The sources were read online through a tool that summarises pages, not as whole books. Page numbers in Kane come from that reading, so check one before quoting it elsewhere.
- The stories follow the Padma Purāṇa, Uttara Khaṇḍa 38 to 63, in N. A. Deshpande's translation. They are retold in new words, because that translation is under copyright. Chapter 41 was read on another site than the one linked.
- The chapter for Pāpamocanī could not be opened. Its story comes from a retelling that the page names, and versions differ on the dancer's name.
- No story was found for Paramā, which comes only in an extra month. The guide says so.
- The wording of the intention follows Varāha Purāṇa 39.31. Nārada 1.23.15 and Skanda 2.5.14.8 differ by a word or two.
