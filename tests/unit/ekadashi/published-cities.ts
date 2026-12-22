/**
 * Ekadashis that others have published for other cities, read on 2026-12-22. They check our own calculation and are not used
 * by the app. Entries that disagree with ours are listed in calculate.test.ts and explained in docs/ekadashi.md.
 */
export interface Published {
  city: string
  tradition: 'smarta' | 'vaishnava' | 'iskcon'
  url: string
  /** MM-DD by year. */
  days: Record<string, string>
}

export const cities: Record<string, { latitude: number; longitude: number; timeZone: string }> = {
  'New Delhi': { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' },
  Chennai: { latitude: 13.0878, longitude: 80.2785, timeZone: 'Asia/Kolkata' },
  Bengaluru: { latitude: 12.9719, longitude: 77.5937, timeZone: 'Asia/Kolkata' },
  London: { latitude: 51.5085, longitude: -0.1257, timeZone: 'Europe/London' },
  'New York': { latitude: 40.7143, longitude: -74.006, timeZone: 'America/New_York' },
  Sydney: { latitude: -33.8678, longitude: 151.2073, timeZone: 'Australia/Sydney' },
  Melbourne: { latitude: -37.814, longitude: 144.9633, timeZone: 'Australia/Melbourne' },
  Singapore: { latitude: 1.2897, longitude: 103.8501, timeZone: 'Asia/Singapore' },
  Dubai: { latitude: 25.0657, longitude: 55.1713, timeZone: 'Asia/Dubai' },
  'Lancaster, California': { latitude: 34.698, longitude: -118.1367, timeZone: 'America/Los_Angeles' },
}

export const published: Published[] = [
  {
    city: 'New Delhi', tradition: 'smarta', url: 'https://haindavam.org/festivals/ekadashis/delhi',
    days: {
      2026: '01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20',
    },
  },
  {
    city: 'New Delhi', tradition: 'vaishnava', url: 'https://haindavam.org/festivals/ekadashis/delhi',
    days: {
      2026: '01-14 01-29 02-13 02-28 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-11 07-25 08-09 08-24 09-07 09-23 10-06 10-22 11-05 11-21 12-04 12-20',
    },
  },
  {
    city: 'London', tradition: 'smarta', url: 'https://haindavam.org/festivals/ekadashis/london',
    days: {
      2026: '01-14 01-28 02-13 02-27 03-14 03-28 04-13 04-27 05-13 05-26 06-11 06-25 07-10 07-25 08-08 08-23 09-07 09-22 10-06 10-22 11-04 11-20 12-04 12-20',
    },
  },
  {
    city: 'London', tradition: 'vaishnava', url: 'https://haindavam.org/festivals/ekadashis/london',
    days: {
      2026: '01-14 01-29 02-13 02-28 03-14 03-28 04-13 04-27 05-13 05-26 06-11 06-25 07-11 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20',
    },
  },
  {
    city: 'New York', tradition: 'smarta', url: 'https://haindavam.org/festivals/ekadashis/new-york',
    days: {
      2026: '01-14 01-28 02-12 02-27 03-14 03-28 04-13 04-27 05-12 05-26 06-11 06-25 07-10 07-24 08-08 08-23 09-06 09-22 10-06 10-21 11-04 11-20 12-04 12-19',
    },
  },
  {
    city: 'New York', tradition: 'vaishnava', url: 'https://haindavam.org/festivals/ekadashis/new-york',
    days: {
      2026: '01-14 01-29 02-12 02-28 03-14 03-28 04-13 04-27 05-13 05-26 06-11 06-25 07-10 07-24 08-09 08-23 09-07 09-22 10-06 10-21 11-04 11-20 12-04 12-20',
    },
  },
  {
    city: 'Sydney', tradition: 'smarta', url: 'https://haindavam.org/festivals/ekadashis/sydney',
    days: {
      2026: '01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-10 07-25 08-09 08-24 09-07 09-22 10-06 10-22 11-05 11-21 12-04 12-20',
    },
  },
  {
    city: 'Sydney', tradition: 'vaishnava', url: 'https://haindavam.org/festivals/ekadashis/sydney',
    days: {
      2026: '01-14 01-29 02-13 02-28 03-15 03-29 04-14 04-27 05-13 05-27 06-12 06-25 07-11 07-25 08-09 08-24 09-07 09-23 10-07 10-22 11-05 11-21 12-05 12-20',
    },
  },
  {
    city: 'Dubai', tradition: 'smarta', url: 'https://haindavam.org/festivals/ekadashis/dubai',
    days: {
      2026: '01-14 01-29 02-13 02-27 03-15 03-28 04-13 04-27 05-13 05-26 06-11 06-25 07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20',
    },
  },
  {
    city: 'Dubai', tradition: 'vaishnava', url: 'https://haindavam.org/festivals/ekadashis/dubai',
    days: {
      2026: '01-14 01-29 02-13 02-28 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-11 07-25 08-09 08-23 09-07 09-23 10-06 10-22 11-05 11-21 12-04 12-20',
    },
  },
  {
    city: 'Chennai', tradition: 'smarta', url: 'https://haindavam.org/festivals/ekadashis/chennai',
    days: {
      2026: '01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20',
    },
  },
  {
    city: 'Chennai', tradition: 'vaishnava', url: 'https://haindavam.org/festivals/ekadashis/chennai',
    days: {
      2026: '01-14 01-29 02-13 02-28 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-11 07-25 08-09 08-24 09-07 09-23 10-06 10-22 11-05 11-21 12-04 12-20',
    },
  },
  {
    city: 'Bengaluru', tradition: 'iskcon', url: 'https://www.iskconbangalore.org/ekadashi-calendar/',
    days: {
      2026: '03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-11 07-25 08-09 08-24 09-07 09-22 10-06 10-22 11-05 11-21 12-04 12-20',
      2027: '01-03 01-19 02-02 02-17 03-04 03-18',
    },
  },
  {
    city: 'Singapore', tradition: 'smarta', url: 'https://haindavam.org/festivals/ekadashis/singapore',
    days: {
      2026: '01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-21 12-04 12-20',
    },
  },
  {
    city: 'Singapore', tradition: 'vaishnava', url: 'https://haindavam.org/festivals/ekadashis/singapore',
    days: {
      2026: '01-14 01-29 02-13 02-28 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-11 07-25 08-09 08-24 09-07 09-23 10-06 10-22 11-05 11-21 12-04 12-20',
    },
  },
  {
    city: 'New Delhi', tradition: 'smarta', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-18 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-12 08-28 09-11 09-26 10-11 10-25 11-10 11-24 12-09 12-23',
    },
  },
  {
    city: 'New Delhi', tradition: 'vaishnava', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-19 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-30 08-12 08-28 09-11 09-26 10-11 10-26 11-10 11-24 12-09 12-23',
    },
  },
  {
    city: 'New York', tradition: 'smarta', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-02 01-18 02-01 02-16 03-03 03-18 04-02 04-16 05-02 05-16 05-31 06-14 06-30 07-13 07-29 08-12 08-27 09-11 09-26 10-10 10-25 11-09 11-23 12-09 12-23',
    },
  },
  {
    city: 'New York', tradition: 'vaishnava', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-18 02-01 02-17 03-03 03-18 04-02 04-16 05-02 05-16 05-31 06-14 06-30 07-13 07-29 08-12 08-28 09-11 09-26 10-10 10-25 11-09 11-23 12-09 12-23',
    },
  },
  {
    city: 'Dubai', tradition: 'smarta', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-18 02-02 02-17 03-03 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-12 08-28 09-11 09-26 10-11 10-25 11-10 11-24 12-09 12-23',
    },
  },
  {
    city: 'Dubai', tradition: 'vaishnava', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-19 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-30 08-12 08-28 09-11 09-26 10-11 10-25 11-10 11-24 12-09 12-23',
    },
  },
  {
    city: 'London', tradition: 'smarta', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-18 02-01 02-17 03-03 03-18 04-02 04-16 05-02 05-16 05-31 06-14 06-30 07-14 07-29 08-12 08-27 09-11 09-26 10-11 10-25 11-09 11-23 12-09 12-23',
    },
  },
  {
    city: 'London', tradition: 'vaishnava', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-18 02-02 02-17 03-03 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-12 08-28 09-11 09-26 10-11 10-25 11-09 11-24 12-09 12-23',
    },
  },
  {
    city: 'Singapore', tradition: 'smarta', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-18 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-12 08-28 09-11 09-26 10-11 10-25 11-10 11-24 12-09 12-23',
    },
  },
  {
    city: 'Singapore', tradition: 'vaishnava', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-19 02-02 02-17 03-04 03-19 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-30 08-13 08-28 09-11 09-26 10-11 10-26 11-10 11-24 12-10 12-23',
    },
  },
  {
    city: 'Sydney', tradition: 'smarta', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-19 02-02 02-17 03-04 03-18 04-03 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-13 08-28 09-11 09-26 10-11 10-26 11-10 11-24 12-10 12-23',
    },
  },
  {
    city: 'Sydney', tradition: 'vaishnava', url: 'https://hindutone.com/festivals/ekadashi-2027-list-dates/',
    days: {
      2027: '01-03 01-19 02-02 02-17 03-04 03-19 04-03 04-17 05-02 05-16 06-01 06-15 06-30 07-14 07-30 08-13 08-28 09-11 09-26 10-11 10-26 11-10 11-24 12-10 12-24',
    },
  },
  {
    city: 'New Delhi', tradition: 'smarta', url: 'https://panchangbodh.com/ekadashi-dates-timings/2027',
    days: {
      2027: '01-03 01-18 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-29 08-12 08-28 09-11 09-26 10-11 10-25 11-10 11-24 12-09 12-23',
    },
  },
  {
    city: 'New Delhi', tradition: 'vaishnava', url: 'https://panchangbodh.com/ekadashi-dates-timings/2027',
    days: {
      2027: '01-03 01-19 02-02 02-17 03-04 03-18 04-02 04-17 05-02 05-16 06-01 06-14 06-30 07-14 07-30 08-12 08-28 09-11 09-26 10-11 10-26 11-10 11-24 12-09 12-23',
    },
  },
  {
    city: 'New Delhi', tradition: 'smarta', url: 'https://panchangbodh.com/ekadashi-dates-timings/2026',
    days: {
      2026: '01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20',
    },
  },
  {
    city: 'New Delhi', tradition: 'vaishnava', url: 'https://panchangbodh.com/ekadashi-dates-timings/2026',
    days: {
      2026: '01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25 07-11 07-25 08-09 08-24 09-07 09-22 10-06 10-22 11-05 11-21 12-04 12-20',
    },
  },
  {
    city: 'Melbourne', tradition: 'iskcon', url: 'https://www.harekrishnamelbourne.com.au/wp-content/uploads/2025/11/2026-IM-A1-wall-planner-USE.pdf',
    days: {
      2026: '01-15 01-29 02-13 02-28 03-15 03-29 04-14 04-27 05-13 05-27 06-11 06-25 07-11 07-25 08-09 08-24 09-07 09-22 10-07 10-22 11-05 11-21 12-05 12-20',
    },
  },
  {
    city: 'Lancaster, California', tradition: 'iskcon', url: 'https://www.drikpanchang.com/iskcon/iskcon-ekadashi-list.html?year=2026',
    days: {
      2026: '01-13 01-28 02-12 02-27 03-14 03-28 04-13 04-27 05-12 05-26 06-11 06-25 07-10 07-25 08-08 08-23 09-07 09-22 10-06 10-21 11-04 11-20 12-04 12-20',
    },
  },
  {
    city: 'Lancaster, California', tradition: 'iskcon', url: 'https://www.drikpanchang.com/iskcon/iskcon-ekadashi-list.html?year=2027',
    days: {
      2027: '01-02 01-18 02-02 02-17 03-03 03-18 04-02 04-16 05-02 05-16 05-31 06-14 06-30 07-13 07-29 08-12 08-27 09-11 09-26 10-10 10-25 11-09 11-23 12-09 12-23',
    },
  },
]

/** When to break each Smarta fast in New Delhi: https://panchangbodh.com/ekadashi-dates-timings/2027 */
export const delhiBreakFast: [string, string][] = [
  ['2027-01-04T07:14', '2027-01-04T09:18'],
  ['2027-01-19T13:34', '2027-01-19T15:41'],
  ['2027-02-03T07:08', '2027-02-03T09:19'],
  ['2027-02-18T06:57', '2027-02-18T09:12'],
  ['2027-03-05T06:42', '2027-03-05T09:02'],
  ['2027-03-19T07:14', '2027-03-19T08:52'],
  ['2027-04-03T13:39', '2027-04-03T16:09'],
  ['2027-04-18T05:53', '2027-04-18T07:43'],
  ['2027-05-03T05:39', '2027-05-03T08:18'],
  ['2027-05-17T05:29', '2027-05-17T08:12'],
  ['2027-06-02T05:23', '2027-06-02T08:09'],
  ['2027-06-15T13:45', '2027-06-15T16:32'],
  ['2027-07-01T05:26', '2027-07-01T08:13'],
  ['2027-07-15T05:32', '2027-07-15T08:18'],
  ['2027-07-30T13:48', '2027-07-30T16:31'],
  ['2027-08-13T13:45', '2027-08-13T16:24'],
  ['2027-08-29T05:57', '2027-08-29T08:31'],
  ['2027-09-12T06:04', '2027-09-12T08:33'],
  ['2027-09-27T06:11', '2027-09-27T08:35'],
  ['2027-10-12T06:19', '2027-10-12T08:38'],
  ['2027-10-26T13:12', '2027-10-26T15:26'],
  ['2027-11-11T06:40', '2027-11-11T08:50'],
  ['2027-11-25T06:51', '2027-11-25T08:58'],
  ['2027-12-10T13:15', '2027-12-10T15:20'],
  ['2027-12-24T07:10', '2027-12-24T09:14'],
]

/** When to break each fast, from the ISKCON Melbourne planner. We put its columns into months ourselves. */
export const melbourneBreakFast: [string, string][] = [
  ['2026-01-16T06:15', '2026-01-16T11:04'],
  ['2026-01-30T06:31', '2026-01-30T11:12'],
  ['2026-02-14T06:48', '2026-02-14T11:18'],
  ['2026-03-01T07:04', '2026-03-01T11:22'],
  ['2026-03-16T07:18', '2026-03-16T11:25'],
  ['2026-03-30T07:31', '2026-03-30T11:26'],
  ['2026-04-15T06:46', '2026-04-15T10:28'],
  ['2026-04-28T06:58', '2026-04-28T10:31'],
  ['2026-05-14T07:12', '2026-05-14T10:34'],
  ['2026-05-28T07:23', '2026-05-28T10:39'],
  ['2026-06-12T08:23', '2026-06-12T10:44'],
  ['2026-06-26T07:36', '2026-06-26T10:47'],
  ['2026-07-12T07:34', '2026-07-12T10:48'],
  ['2026-07-26T07:25', '2026-07-26T10:46'],
  ['2026-08-10T07:11', '2026-08-10T10:40'],
  ['2026-08-25T06:52', '2026-08-25T10:32'],
  ['2026-09-08T06:31', '2026-09-08T10:22'],
  ['2026-09-23T08:31', '2026-09-23T10:11'],
  ['2026-10-08T06:45', '2026-10-08T11:00'],
  ['2026-10-23T06:24', '2026-10-23T10:51'],
  ['2026-11-06T06:08', '2026-11-06T10:45'],
  ['2026-11-22T05:55', '2026-11-22T10:27'],
  ['2026-12-06T05:51', '2026-12-06T06:23'],
  ['2026-12-21T07:06', '2026-12-21T10:50'],
]
