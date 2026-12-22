# Ekadashi dates

`app/almanac/calculate.ts` works out the dates for any place. `content/ekadashi/dallas.json` holds every Ekadashi in Dallas from 2026 to 2040. `node tools/ekadashi/write.ts` makes it, and a test fails if the file and the calculation disagree.

## Other cities

The reader chooses a city from a list, on the Ekadashi page or in Settings. The list is searched on the device, the choice is kept only there, and the app never asks for a location. Dates for this year and the next two are then worked out on the device by the same calculation, and kept until the next update or new year. "Today" is always the date on the device's own clock, so the page says when that clock is not on the chosen city's time.

`content/places/cities.json` holds 8,746 cities, made by `tools/almanac/cities.ts` from a GeoNames table of March 2023. It has towns from 15,000 people in India and a few other countries, from 30,000 in the United States, Canada, Britain and others, and from 100,000 elsewhere, besides capitals. Of two towns that would look the same in the list, only the larger is there. Places more than 65.5 degrees from the equator are left out, because the sun does not rise there every day.

## In the reader's own calendar

"Add to my calendar" makes a calendar file on the device for the next 12 months: the evening before at 6 PM, the day itself, and the time to break the fast. Each entry has a lasting identity that is the same in every city, so a calendar that supports it updates an entry instead of adding it twice.

`public/calendar/ekadashi-dallas.ics` is a calendar to follow, for Dallas until the end of 2031. `tools/ekadashi/write.ts` makes it too. Give `MADE` a later time there when dates change.

**Not tried yet:** opening the file or following the link in a real Google or Apple calendar, and whether alerts sound. The steps are in [needs-somesh.md](needs-somesh.md).

## How a date is found

Positions of the sun and moon come from [Astronomy Engine](https://github.com/cosinekitty/astronomy). A lunar day (tithi) is 12 degrees of distance between them, and Ekadashi is the eleventh in each half of the month. Sunrise is when the upper edge of the sun appears on a level horizon, allowing for refraction. The last part of the night (arunodaya) is the 96 minutes before it.

| Situation | Smarta | Vaishnava |
|---|---|---|
| Ekadashi at one sunrise, already begun 96 minutes before it | That day | That day |
| Ekadashi begins less than 96 minutes before sunrise | That day | Next day |
| Ekadashi at two sunrises, Dvadashi at the third | Second day | Second day |
| Ekadashi at two sunrises, Dvadashi over before the third | First day | Second day |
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

Read on 2026-12-21 and 22. The lists are in `tests/unit/ekadashi/published.ts` and `published-cities.ts`, and the tests compare every one.

| Calendar | Result |
|---|---|
| ISKCON Houston, 2025 and 2026, calculated here for Houston | All 49 dates agree |
| [Haindavam for Dallas](https://haindavam.org/festivals/ekadashis/dallas), Smarta 2026 | All 24 agree |
| The same page, Vaishnava 2026 | 23 of 24 agree. For Āmalakī it gives February 28 and we give February 27, as does the Houston temple |
| Times to break the fast: ISKCON Houston, 2025 and 2026, calculated here for Houston | All 49 agree to within 2 minutes |
| Times to break the fast: [HinduTone for Dallas](https://hindutone.com/festivals/ekadashi-vrat-guide-dates-rules-significance/), Smarta, November 2026 to January 2027 | All 6 agree to within 2 minutes |

| Smarta days: Haindavam for New Delhi, Chennai, London, New York, Sydney, Singapore and Dubai, 2026 | All 168 agree |
| Smarta days: [HinduTone](https://hindutone.com/festivals/ekadashi-2027-list-dates/) for the same cities except Chennai, 2027 | 149 of 150 agree. For Kāmikā in Sydney it gives July 29 and we give July 30, which a few minutes decide |
| Vaishnava days: HinduTone, the same six cities, 2027 | All 150 agree |
| Vaishnava days: Haindavam, the same seven cities, 2026 | All agree but Āmalakī and Pārśva, which it puts a day later in most cities. The other lists agree with us |
| [Panchang Bodh](https://panchangbodh.com/ekadashi-dates-timings/2027) for New Delhi, both traditions, 2026 and 2027 | All 98 agree, and all 25 Smarta times to break the fast are within 2 minutes |
| ISKCON days: [Bengaluru](https://www.iskconbangalore.org/ekadashi-calendar/), Melbourne 2026, and Drik Panchang's ISKCON list for Lancaster, California, 2026 and 2027 | All 99 agree, once the longer moon day below is counted |
| Sri Chaitanya Saraswat Math, Nabadwip, March 2026 to March 2027. Not in the tests | 24 of 26 agree. For Prabodhinī (November 2026) and Āmalakī (March 2027) it gives a day earlier. It uses other sunrise times |

HinduTone copied its days from Drik Panchang. All of these were read through a tool that extracts text from pages, and the months of the Melbourne planner were put in order by us.

No ISKCON Dallas calendar was found, and Drik Panchang's Dallas pages could not be opened.

## What is uncertain

- **Dvadashi over before the following sunrise, Smarta day.** Authorities differ. We use the day before, so that the fast can be broken within Dvadashi. The Dallas calendar does the same for December 19, 2026. A calendar that only looks at sunrise gives the next day. This affects about one Ekadashi in twenty.
- **Ekadashi at two sunrises, Smarta day.** Until 2026-12-22 we always gave the first day. All 10 such days in the lists for other cities are the second day, so we now give that when Dvadashi is still there at the third sunrise. This moved 14 Dallas dates, the first from September 10 to September 11, 2027. No published example was found of the rarer case, where we keep the first day.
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
- **Special Vaishnava days.** When the full or new moon day that follows covers two sunrises, ISKCON fasts a day later than Ekadashi. The other Vaishnava calendars we read do not. The app keeps the earlier day and names ISKCON's beside it, first for Dallas on January 22, 2028. The calendar file has only the earlier day. Some calendars also move the fast for certain stars on Dvadashi, which we do not calculate.
- **Dates that rest on a few minutes.** If moving sunrise by 5 minutes would change the day, the app says so. There are 2 for Dallas before 2041.
