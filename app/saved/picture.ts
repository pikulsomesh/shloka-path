import { tick } from 'svelte'
import { familyOf } from '../lib/script-fonts'
import { settings } from '../lib/settings.svelte'
import { languages } from '../meanings/languages'
import type { Share } from './subject'

const WIDTH = 1080
const EDGE = 84
const ROOM = WIDTH - 2 * EDGE

interface Style {
  size: number
  /** Space from one row to the next, as a share of the size. */
  leading: number
  colour: string
  family: string
  weight?: number
}

interface Row {
  text: string
  style: Style
  x: number
  /** From the top of the picture to the line the letters stand on. */
  y: number
  align: 'left' | 'center'
  /** Added hyphens are in the colour of the reading marks, as they are in the app. */
  marked: boolean
}

/** Resolves the app's own colours and typefaces, by day, whatever the learner's theme is. */
function readLook() {
  const probe = document.createElement('span')
  probe.style.colorScheme = 'light'
  document.body.append(probe)
  const colour = (name: string) => {
    probe.style.color = `var(--${name})`
    return getComputedStyle(probe).color
  }
  const family = (name: string, first?: string) => {
    probe.style.fontFamily = `${first ? `'${first}', ` : ''}var(--${name})`
    return getComputedStyle(probe).fontFamily
  }
  const { script } = languages[settings.meanings]
  const look = {
    paper: colour('paper'), ink: colour('ink'), muted: colour('muted'), accent: colour('accent'), wash: colour('accent-wash'),
    line: colour('line'), mark: colour('mark'), panel: colour('panel'), panelEnd: colour('panel-end'),
    script: family('script'), roman: family('verse'), ui: family('ui'),
    meaning: script === 'devanagari' ? family('deva') : family('verse', familyOf(script)),
  }
  probe.remove()
  return look
}

const font = ({ weight = 400, size, family }: Style) => `${weight} ${size}px ${family}`

/** Breaks text into rows that fit, at spaces and, for the verse, after its added hyphens. */
function wrap(context: CanvasRenderingContext2D, text: string, room: number, atHyphens: boolean): string[] {
  const rows: string[] = []
  let row = ''
  for (const part of text.split(atHyphens ? /(?<=[ -])/ : /(?<= )/)) {
    if (row && context.measureText((row + part).trimEnd()).width > room) {
      rows.push(row.trimEnd())
      row = ''
    }
    row += part
  }
  return row.trim() ? [...rows, row.trimEnd()] : rows
}

/** Draws the verse on a canvas, on this device. It is as tall as the text needs, and at least square. */
export async function drawPicture(canvas: HTMLCanvasElement, share: Share): Promise<void> {
  await tick() // The page takes on a newly chosen script, and its typeface, a moment after this is called.
  const look = readLook()
  const sanskrit = [share.speaker, ...share.lines.flat(), share.parts, ...share.words.map(({ word }) => word)].join(' ')
  const meanings = [share.meaning, ...share.words.map(({ meaning }) => meaning)].join(' ')
  // A canvas does not wait for typefaces by itself. If one cannot be loaded, the device's own is used.
  await Promise.allSettled([
    document.fonts.load(`40px ${look.script}`, sanskrit),
    document.fonts.load(`40px ${look.meaning}`, meanings),
    document.fonts.load(`40px ${look.roman}`, share.title),
    document.fonts.load(`700 40px ${look.roman}`, 'Shloka Path'),
  ])

  const context = canvas.getContext('2d')!
  const rows: Row[] = []
  let y = EDGE

  function add(text: string, style: Style, { x = EDGE, room = ROOM, align = 'left' as Row['align'], marked = false } = {}) {
    context.font = font(style)
    let parts = wrap(context, text, room, marked)
    // Centred rows are made about equally long, so that no word is left alone on the last one.
    for (let less = room - 20; align === 'center' && parts.length > 1 && less > room / 2; less -= 20) {
      const even = wrap(context, text, less, marked)
      if (even.length > parts.length) break
      parts = even
    }
    for (const part of parts) {
      rows.push({ text: part, style, x: align === 'center' ? WIDTH / 2 : x, y: y + style.size * (style.leading / 2 + 0.3), align, marked })
      y += style.size * style.leading
    }
  }

  // One size for the whole verse: the largest at which no quarter has to wrap, down to a size that is still easy to read.
  const quarters = share.lines.flat()
  const largest = quarters.length > 1 ? 66 : 96
  context.font = font({ size: largest, leading: 1, colour: '', family: look.script })
  const widest = Math.max(...quarters.map((quarter) => context.measureText(quarter).width))
  const size = Math.max(42, Math.min(largest, Math.floor((largest * ROOM) / widest)))
  const verse: Style = { size, leading: 1.6, colour: look.ink, family: look.script }

  add(share.title, { size: 34, leading: 1.4, colour: look.muted, family: look.roman }, { align: 'center' })
  y += 36
  if (share.speaker) add(share.speaker, { ...verse, size: size * 0.75, colour: look.muted }, { align: 'center', marked: true })
  for (const quarter of quarters) add(quarter, verse, { align: 'center', marked: true })
  if (share.parts) add(share.parts, { ...verse, size: 46, colour: look.muted }, { align: 'center' })
  y += 28
  let panelEnd = y
  const panelRows = rows.length

  y += 44
  if (share.meaning) add(share.meaning, { size: 42, leading: 1.4, colour: look.ink, family: look.meaning }, { align: share.meaning.length < 90 ? 'center' : 'left' })
  for (const { word, meaning } of share.words) {
    const left = 380
    const top = y
    add(word, { size: 36, leading: 1.4, colour: look.accent, family: look.script }, { room: left - 24 })
    const below = y
    y = top
    add(meaning, { size: 34, leading: 1.48, colour: look.ink, family: look.meaning }, { x: EDGE + left, room: ROOM - left })
    y = Math.max(y, below) + 10
  }

  const top = y
  const small: Style = { size: 26, leading: 1.45, colour: look.muted, family: look.ui }
  y += 28
  const label = rows.length
  if (share.unreviewed) add(share.unreviewed, { ...small, colour: look.accent })
  const labelled = rows.length - label
  if (labelled) y += 12
  if (share.by) add(share.by, small)
  add(`Licence: ${share.licence}`, small)
  y += 12
  add('Shloka Path', { size: 34, leading: 1.4, colour: look.accent, family: look.roman, weight: 700 })
  add(share.link.replace('https://', '').split('#')[0]!, small)
  y += EDGE - 24

  const height = Math.ceil(Math.max(y, WIDTH))
  // On a short picture, the credits stand at the foot, and the meaning, or else the verse, in the middle of what is left.
  const spare = height - y
  const hasMeaning = label > panelRows
  rows.forEach((row, i) => {
    if (i >= label) row.y += spare
    else if (hasMeaning ? i >= panelRows : i >= 1) row.y += spare / 2
  })
  if (!hasMeaning) panelEnd += spare

  canvas.width = WIDTH // This also clears it.
  canvas.height = height
  context.fillStyle = look.paper
  context.fillRect(0, 0, WIDTH, height)
  const panel = context.createLinearGradient(0, 0, WIDTH, panelEnd)
  panel.addColorStop(0, look.panel)
  panel.addColorStop(1, look.panelEnd)
  context.fillStyle = panel
  context.fillRect(0, 0, WIDTH, panelEnd)
  context.fillStyle = look.line
  context.fillRect(EDGE, top + spare + 6, ROOM, 2)
  if (labelled) {
    context.fillStyle = look.wash
    const first = rows[label]!
    context.beginPath()
    context.roundRect(EDGE - 20, first.y - small.size * 1.15, ROOM + 40, labelled * small.size * small.leading + 8, 20)
    context.fill()
  }
  for (const row of rows) drawRow(context, row, look.mark)
}

function drawRow(context: CanvasRenderingContext2D, { text, style, x, y, align, marked }: Row, mark: string): void {
  context.font = font(style)
  context.textAlign = 'left'
  let at = align === 'center' ? x - context.measureText(text).width / 2 : x
  for (const part of marked ? text.split(/(-)/) : [text]) {
    context.fillStyle = part === '-' ? mark : style.colour
    context.fillText(part, at, y)
    at += context.measureText(part).width
  }
}

export const toFile = (canvas: HTMLCanvasElement, name: string): Promise<File> =>
  new Promise((done, fail) =>
    canvas.toBlob((blob) => (blob ? done(new File([blob], name, { type: 'image/png' })) : fail(new Error('The picture could not be made.'))), 'image/png'),
  )
