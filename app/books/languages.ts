/** The name shown beside a book that is not in Sanskrit. */
export const LANGUAGES = { sa: 'Sanskrit', or: 'Odia', awa: 'Awadhi' } as const

export type Language = keyof typeof LANGUAGES
