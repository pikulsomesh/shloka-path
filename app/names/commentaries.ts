/** content/traditions/<text>.json */
export interface CommentariesFile {
  text: string
  /** Changed to "approved" only when a person has compared the sentences with the book. */
  review: 'unreviewed' | 'approved'
  names: Explained[]
}

/** One name that two commentaries explain differently. Each sentence restates what is printed for that name. */
export interface Explained {
  n: number
  shankara: string
  vyakhya: string
}

let file: Promise<CommentariesFile> | undefined

/** The comparisons, which are loaded the first time that somebody needs them. */
export async function loadCommentaries(): Promise<CommentariesFile> {
  file ??= import('../../content/traditions/vsn.json').then((loaded) => loaded.default as CommentariesFile)
  try {
    return await file
  } catch (error) {
    file = undefined // So that the next visit tries again.
    throw error
  }
}
