import type { Chapter, Division } from '../../content/books.types'

/** What a chapter is called, such as "Uttara Khaṇḍa 40". The only chapter of a part goes by the name of the part. */
export const headingOf = (part: Pick<Division, 'title'> & { chapters: readonly unknown[] }, { id }: Pick<Chapter, 'id'>) => (part.chapters.length === 1 ? part.title : `${part.title} ${id}`)
