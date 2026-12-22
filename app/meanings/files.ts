/** Addresses only. The files are fetched, and kept for offline use, when their language is chosen. */
const urls = import.meta.glob<string>(['../../content/meanings/*/*.json', '!../../content/meanings/en/*'], { query: '?url', import: 'default', eager: true })

/** The files of a language, by text id. */
export const filesOf = (language: string): [string, string][] =>
  Object.entries(urls).flatMap(([path, url]) => {
    const [folder, file] = path.split('/').slice(-2) as [string, string]
    return folder === language ? [[file.replace('.json', ''), url] as [string, string]] : []
  })
