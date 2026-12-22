# The birth star

`#/birth-star` gives the star (nakṣatra) and quarter (pada) the moon was in at birth, and the verse that custom links to it. Everything is worked out on the device. The calculation is in `app/almanac/moon.ts` and `app/birth-star/birth.ts`.

## Rules

1. The date and time are read as the clock of the chosen city on that date. The device's own time zone records give summer time and old changes. The place matters only through its time zone, so a larger city in the same zone gives the same star.
2. The moon's place is seen from the centre of the earth, and measured from the start of Aśvinī by the **Lahiri ayanamsa**. The small sway of the earth's axis (nutation) is taken out, as the Swiss Ephemeris does.
3. Each star is 13°20′ and each quarter 3°20′. The moon crosses a quarter in about six hours.

## What the page says when it is not certain

- **Time not known:** every quarter of that date is listed with its hours. None is picked.
- **Within 15 minutes of a change:** it names the other quarter.
- **A time the clocks showed twice** (when summer time ended): both answers, if they differ. **A time they skipped:** it asks for the time to be checked.
- **India before 1956:** Kolkata kept its own clock until 1948 (UTC+5:53) and Mumbai until 1955 (UTC+4:51), by [Time in India](https://en.wikipedia.org/wiki/Time_in_India). We use Indian Standard Time, and for places in West Bengal or Maharashtra the page says when that city's clock would change the answer.
- **Elsewhere before 1970:** time zone records have gaps, so the page says when an hour either way would change the answer.
- **Other ayanamsas:** Krishnamurti is about 0.10° and Raman about 1.45° from Lahiri. The page names them when they give another quarter. Raman does so for about four births in ten.
- **Vākya almanacs**, used by some temples and families, follow older tables and can differ by hours. We do not calculate them.

## Checks

| Compared with | Result |
|---|---|
| [mypanchang.com](https://www.mypanchang.com/), Bengaluru, December 2026: the end of 31 stars | All within one minute |
| Swiss Ephemeris 2.10.03, Lahiri: the moon at 60 random minutes from 1910 to 2034 | All within 12 arcseconds, about 25 seconds of time |
| Two charts on panchangbodh.com (1937 and 1965) and a [sample report](https://roxyapi.com/reports/samples/kundli.pdf) for Berlin in summer time (1990) | Same star and quarter |

The web pages were read through a tool that extracts text. Drik Panchang's quarter tables could not be opened. The published numbers are in `tests/unit/birth-star/published.ts`.

## Which verse goes with which star

Verse number = 4 × (star − 1) + quarter. Aśvinī's first quarter is verse 1, and Revatī's fourth is the vanamālī verse, as number 108. It is described by [HinduTone](https://hindutone.com/pooja-slokas-and-mantras/vishnu-sahasranama-the-sacred-thousand-names-of-lord-vishnu-and-nakshatra-based-chanting/) and in an [appendix to a book on the names](https://github.com/slnwriteups/vedanta-yojana-source/pull/124). Both call it a devotional custom that is not in the Mahābhārata or Parāśara Bhaṭṭar's commentary. No older source was found. Some editions number the verses differently.

## Private details

The date, time and place are never saved, synced or sent. "Keep this star" saves one number, the quarter, on the device. "Delete my data" removes it.
