import { releases } from '../../content/news.json'
import { remembered } from '../lib/settings.svelte'

export const NEWS_SEEN = 'shloka-path-news'
/** The newest release that has notes. */
export const newest = releases[0]!

export interface Day {
  date: string
  notes: (typeof releases)[number]['notes']
}

/** Two releases on one day are one list to a reader. */
export function byDay(all: typeof releases): Day[] {
  const days: Day[] = []
  for (const { date, notes } of all) {
    const last = days.at(-1)
    if (last?.date === date) last.notes = [...last.notes, ...notes]
    else days.push({ date, notes })
  }
  return days
}

/** Whether the notes hold something this reader has not been told. To somebody new, everything is new, so they are told nothing. */
export const isNews = (seen: string | null, newestId: string, usedBefore: boolean): boolean =>
  seen === null ? usedBefore : seen !== newestId

function unread(): boolean {
  try {
    const seen = localStorage.getItem(NEWS_SEEN)
    // Settings are saved on every visit, also by the versions from before there were notes.
    const news = isNews(seen, newest.id, remembered.size > 0)
    if (!news && seen === null) localStorage.setItem(NEWS_SEEN, newest.id)
    return news
  } catch {
    return false // It could not be remembered, and would come back every time.
  }
}

class News {
  unread = $state(unread())

  /** The reader has opened the notes or put the line away. It returns with the next release that has notes. */
  close() {
    this.unread = false
    try {
      localStorage.setItem(NEWS_SEEN, newest.id)
    } catch {
      // Storage is blocked, so there was no line to begin with.
    }
  }
}

export const news = new News()
