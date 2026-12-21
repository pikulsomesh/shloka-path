// How well a piece of text explains a recording, whatever way the model would cut that text into tokens.
import { isConsonant, isVowel, toDevanagari } from '../lib/sanskrit.ts'
import { beforeNext, echoOf, type Sound } from './sounds.ts'
import type { ModelOutput } from './types.ts'

const VIRAMA = '्'
const FLOOR = 1e-6 // no single moment may rule a text out

/** Turns raw model scores into probabilities. Works on raw scores and on log probabilities. */
export function toProbabilities({ data, frames, classes }: ModelOutput): Float32Array {
  if (data.length !== frames * classes) throw new Error('The model output does not have the size it claims.')
  const out = new Float32Array(data.length)
  for (let t = 0; t < frames; t++) {
    const row = data.subarray(t * classes, (t + 1) * classes)
    let max = -Infinity
    for (const x of row) if (x > max) max = x
    let sum = 0
    for (const x of row) sum += Math.exp(x - max)
    for (let c = 0; c < classes; c++) out[t * classes + c] = Math.exp(row[c]! - max) / sum
  }
  return out
}

interface Node {
  token: number
  next: Map<string, Node>
}

/** The vocabulary as a tree of letters. "▁" only marks a space, so it is ignored at the start of a token. */
export interface Tokens {
  root: Node
  space: number
  /** Tokens that differ only by the space mark, by the token kept in the tree. */
  twins: Map<number, number>
}

export function readTokens(vocab: readonly string[]): Tokens {
  const root: Node = { token: 0, next: new Map() }
  const twins = new Map<number, number>()
  for (const [id, token] of vocab.entries()) {
    const letters = [...token.replace(/^▁/, '')]
    if (!letters.length || letters.some((l) => !/\p{Script=Devanagari}/u.test(l))) continue
    let node = root
    for (const letter of letters) {
      let next = node.next.get(letter)
      if (!next) node.next.set(letter, (next = { token: 0, next: new Map() }))
      node = next
    }
    if (node.token) twins.set(node.token, id)
    else node.token = id
  }
  return { root, space: vocab.indexOf('▁'), twins }
}

/** The ways one sound may be written, given its neighbours. */
function spellings(sounds: Sound[], i: number): string[] {
  const { sound, doubled } = sounds[i]!
  const next = sounds[i + 1]?.sound
  if (isVowel(sound)) {
    const afterConsonant = isConsonant(sounds[i - 1]?.sound)
    const spelt = afterConsonant ? toDevanagari('k' + sound).slice(1) : toDevanagari(sound)
    if (sound === 'ṛ' && afterConsonant) return [spelt, '्रि', '्रु']
    // The a that an avagraha stands for is not said.
    return sound === 'e' || sound === 'o' ? [spelt, spelt + 'ऽ'] : [spelt]
  }
  if (sound === 'ṃ') return ['ं', 'म' + VIRAMA]
  if (sound === 'ḥ') {
    const vowel = sounds[i - 1]?.sound
    return isVowel(vowel) && !isVowel(next) ? ['ः', toDevanagari('h' + echoOf(vowel!))] : ['ः']
  }
  const end = isVowel(next) ? '' : VIRAMA
  const letter = toDevanagari(sound).replace(VIRAMA, '')
  const out = [letter + end]
  if (isConsonant(next) && beforeNext('ṃ', next) === sound) out.push('ं')
  if ('śṣs'.includes(sound) && next === sound) out.push('ः')
  if (sound === 'ch') out.push('च्' + letter + end)
  else if (doubled) out.push(toDevanagari(sound.replace('h', '')) + letter + end)
  return out
}

interface Edge {
  from: number
  to: number
  token: number
}

function edgesFor(sounds: Sound[], tokens: Tokens): { edges: Edge[]; size: number } {
  // A network of letters: every path from the first point to the last spells the text in one of its forms.
  const letters: { letter: string; to: number }[][] = [[]]
  let here = 0
  for (let i = 0; i < sounds.length; i++) {
    const om = sounds[i]!.sound === 'o' && sounds[i + 1]?.sound === 'ṃ' && !isConsonant(sounds[i - 1]?.sound)
    const ways = om ? ['ॐ', 'ओं', 'ओम्'] : spellings(sounds, i)
    if (om) i++
    // A short "a" after a consonant is already part of the consonant's letter.
    if (ways[0] === '') continue
    const inner: { at: number; letter: string }[] = []
    for (const way of ways) {
      const chars = [...way]
      let at = here
      for (const [n, letter] of chars.entries()) {
        if (n === chars.length - 1) inner.push({ at, letter })
        else {
          letters.push([])
          letters[at]!.push({ letter, to: letters.length - 1 })
          at = letters.length - 1
        }
      }
    }
    letters.push([])
    here = letters.length - 1
    for (const { at, letter } of inner) letters[at]!.push({ letter, to: here })
  }
  const found = new Map<string, Edge>()
  const walk = (start: number, at: number, node: Node) => {
    if (node.token) found.set(`${start} ${at} ${node.token}`, { from: start, to: at, token: node.token })
    for (const { letter, to } of letters[at]!) {
      const next = node.next.get(letter)
      if (next) walk(start, to, next)
    }
  }
  for (let at = 0; at < letters.length; at++) walk(at, at, tokens.root)
  return { edges: [...found.values()].sort((a, b) => a.to - b.to), size: here + 1 }
}

/** Log likelihood of the text, over every way of cutting it into tokens and every timing. */
export function explain(probabilities: Float32Array, classes: number, sounds: Sound[], tokens: Tokens): number {
  const { edges, size } = edgesFor(sounds, tokens)
  const frames = probabilities.length / classes
  const count = edges.length
  const last = size - 1
  const resting = new Float64Array(size) // at a point in the text, in silence
  const arrived = new Float64Array(size) // at a point, still sounding a token
  const sounding = new Float64Array(count)
  // A token cannot follow itself without a gap, so those pairs are taken out again below.
  const repeats = edges.map((edge) => edges.flatMap((other, n) => (other.to === edge.from && other.token === edge.token ? [n] : [])))
  resting[0] = 1
  let log = 0
  for (let t = 0; t < frames; t++) {
    const row = t * classes
    const p = (id: number) => probabilities[row + id]!
    const silence = Math.max(FLOOR, p(0) + (tokens.space > 0 ? p(tokens.space) : 0))
    let sum = 0
    const before = arrived.slice()
    const old = sounding.slice()
    arrived.fill(0)
    for (let n = 0; n < count; n++) {
      const { from, to, token } = edges[n]!
      let reach = resting[from]! + before[from]!
      for (const other of repeats[n]!) reach -= old[other]!
      const twin = tokens.twins.get(token)
      const value = (old[n]! + Math.max(0, reach)) * Math.max(FLOOR, p(token) + (twin ? p(twin) : 0))
      sounding[n] = value
      arrived[to]! += value
      sum += value
    }
    for (let v = 0; v < size; v++) {
      resting[v] = (resting[v]! + before[v]!) * silence
      sum += resting[v]!
    }
    if (sum === 0) return -Infinity
    log += Math.log(sum)
    for (let n = 0; n < count; n++) sounding[n]! /= sum
    for (let v = 0; v < size; v++) {
      resting[v]! /= sum
      arrived[v]! /= sum
    }
  }
  return log + Math.log(resting[last]! + arrived[last]!)
}
