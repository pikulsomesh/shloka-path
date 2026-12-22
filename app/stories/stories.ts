/** content/stories/<text>.json */
export interface StoryFile {
  /** Changed to "approved" only when a person has read the stories. */
  review: 'unreviewed' | 'approved'
  stories: Story[]
}

export interface Story {
  /** The address of the story, #/stories/<id>. */
  id: string
  title: string
  /** The names it belongs to. The first one is the name it is mainly told for. */
  names: number[]
  /** Paragraphs. */
  text: string[]
  source: { work: string; place: string; translation?: string }
  /** Where another telling or the commentary differs. */
  note?: string
}

let file: Promise<StoryFile> | undefined

/** The stories, which are loaded the first time that somebody needs them. */
export async function loadStories(): Promise<StoryFile> {
  file ??= import('../../content/stories/vsn.json').then((loaded) => loaded.default as StoryFile)
  try {
    return await file
  } catch (error) {
    file = undefined // So that the next visit tries again.
    throw error
  }
}
