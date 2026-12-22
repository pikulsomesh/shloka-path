import type { Verse } from '../../content/types'
import { meaningOfVerse } from '../lib/meanings'
import { loadWords } from '../lib/late-words'
import { settings } from '../lib/settings.svelte'
import { findVerse } from '../lib/text'
import { thisDevice } from '../lib/this-device.svelte'
import { simpleMeaningOf } from '../meanings/simple'
import { verseSource } from '../meanings/sources'
import { translate } from '../meanings/translations.svelte'

export interface Spoken {
  text: string
  /** The lang code of the text. */
  lang: string
}

/** The meaning of a verse as it is shown: in the chosen language, or in English where there is no translation. */
export async function meaningToSpeak(id: string): Promise<Spoken | undefined> {
  const verse = findVerse(id)?.verse
  if (!verse) return undefined
  const chosen = await meaningOf(verse)
  if (!chosen) return undefined
  const own = translate(verseSource(verse, chosen.field), chosen.english)
  return own ? { text: own, lang: settings.meanings } : { text: chosen.english, lang: 'en' }
}

async function meaningOf(verse: Verse): Promise<{ english: string; field: 'simple' | 'meaning' } | undefined> {
  const simple = settings.depth === 'simple' && (await simpleMeaningOf(verse))
  if (simple) return { english: simple, field: 'simple' }
  await loadWords().catch(() => {}) // The meanings of some texts come late.
  const english = verse.meaning ?? (await meaningOfVerse(verse))?.meaning
  return english ? { english, field: 'meaning' } : undefined
}

const PLAIN: Record<string, string> = { ś: 'sh', ṣ: 'sh', ṛ: 'ri', ṝ: 'ri', ḷ: 'l', ḥ: 'h' }

/** Sanskrit names in English letters that a voice can read. It would pass over or spell out letters with marks. */
export const forEnglishVoice = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[śṣṛṝḷḥ]/gi, (letter) => {
      const plain = PLAIN[letter.toLowerCase()]!
      return letter === letter.toLowerCase() ? plain : plain[0]!.toUpperCase() + plain.slice(1)
    })
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

/** Whole sentences together, up to about this many letters. Some voices break off in a long piece. */
const PIECE = 180

export function piecesOf(text: string): string[] {
  const pieces: string[] = []
  for (const sentence of text.match(/[^.!?।]+(?:[.!?।]+["”’)]*\s*|$)/g) ?? []) {
    const last = pieces.at(-1)
    if (last !== undefined && last.length + sentence.length <= PIECE) pieces[pieces.length - 1] = last + sentence
    else pieces.push(sentence)
  }
  return pieces.map((piece) => piece.trim()).filter(Boolean)
}

const base = (lang: string) => lang.toLowerCase().split(/[-_]/)[0]

/** The voice for a language, one that works without a connection if there is one. */
export function voiceFor<V extends Pick<SpeechSynthesisVoice, 'lang' | 'default' | 'localService'>>(voices: readonly V[], lang: string): V | undefined {
  const fitting = voices.filter((voice) => base(voice.lang) === lang)
  return fitting.find((voice) => voice.default) ?? fitting.find((voice) => voice.localService) ?? fitting[0]
}

/** Milliseconds to wait for the voice to begin. */
const TO_BEGIN = 4000
/** The longest that a piece may take: twice what a slow voice needs. */
const longest = (text: string) => 5000 + text.length * 180

/** Phones stop this voice when the screen is off: iOS, and Chrome on Android (tts_environment_android_impl.cc). */
const stopsWhenHidden = () => ['android', 'iphone', 'ipad'].includes(thisDevice.now.system)

/** Reads meanings aloud with the voice of the device. Whatever goes wrong, it says that it is done, so that the chanting goes on. */
export class Teller {
  constructor(private speech: SpeechSynthesis = speechSynthesis, private find = meaningToSpeak) {}

  /** Must come from a tap. iOS and Chrome let a page speak later only if it has spoken after one. */
  prepare(): void {
    this.speech.cancel()
    const nothing = new SpeechSynthesisUtterance(' ')
    nothing.volume = 0
    this.speech.speak(nothing)
  }

  /** Reads the meaning of a verse and calls done once. What it returns stops the voice, and done is then not called. */
  tell(verse: string, done: () => void): () => void {
    let over = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = () => {
      if (over) return
      over = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', hidden)
      this.speech.cancel()
    }
    const finish = () => {
      if (over) return
      stop()
      done()
    }
    const hidden = () => document.hidden && stopsWhenHidden() && finish()
    document.addEventListener('visibilitychange', hidden)

    const say = (pieces: string[], lang: string) => {
      const [text, ...rest] = pieces
      if (over) return
      if (!text) return finish()
      const voices = this.speech.getVoices()
      const voice = voiceFor(voices, lang)
      // An empty list only means that the browser does not tell.
      if (voices.length && !voice) return finish()
      const words = new SpeechSynthesisUtterance(lang === 'en' ? forEnglishVoice(text) : text)
      words.lang = voice?.lang ?? lang
      if (voice) words.voice = voice
      words.onstart = () => {
        clearTimeout(timer)
        timer = setTimeout(finish, longest(text))
      }
      words.onend = () => {
        clearTimeout(timer)
        say(rest, lang)
      }
      words.onerror = finish
      timer = setTimeout(finish, TO_BEGIN)
      this.speech.speak(words)
    }
    timer = setTimeout(finish, TO_BEGIN)
    if (document.hidden && stopsWhenHidden()) queueMicrotask(finish)
    else {
      this.find(verse).then((found) => {
        clearTimeout(timer)
        if (found) say(piecesOf(found.text), found.lang)
        else finish()
      }, finish)
    }
    return stop
  }
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined'
