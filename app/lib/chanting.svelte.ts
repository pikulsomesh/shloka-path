/** What is being chanted right now. The player fills it in, and SanskritLine lights up that word or line. */
class Chanting {
  /** The line that is heard, as the same object that the page shows. */
  line = $state.raw<object | undefined>()
  /** The printed word that is heard, counted from 0. Missing when only the line is known. */
  word = $state<number | undefined>()
  /** Lines of the verse in the player that a tap can start from. */
  lines = $state.raw<object[]>([])
  /** Plays from the start of a word, or of its line when the words are not timed. */
  playFrom: (line: object, word: number) => void = () => {}
}

export const chanting = new Chanting()
