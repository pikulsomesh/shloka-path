/**
 * Finds the English in a Svelte file and has the app look up its translation.
 *
 * Screens keep plain English in their markup. While the app is built, every sentence there becomes a call of t()
 * from app/lib/labels.ts, which gives the translation, or the English where there is none.
 *
 *   <p>Verse {n} of {all}</p>                    "Verse {1} of {2}"
 *   <p>Read <a href="#/help">Help</a> first</p>  "Read <1>Help</1> first"
 *   <p><Lotus /> made with {#if x}…{/if} it</p>  "made with <1/> it"
 *
 * A translation keeps the numbered tags in the same order. {1} and {2} may change places.
 * A value called label, title, about, heading or advice is looked up too, as in {link.label}, because such words often
 * come from a table: { label: 'Play' }. Other words in a <script> or a .ts file are not found by themselves: write
 * t('Play') or t`Verse ${n}` there. Never give those five names to something a learner typed.
 */
import { parse, type AST } from 'svelte/compiler'

interface Node { type: string; start: number; end: number; [key: string]: unknown }
interface Edit { start: number; end: number; text: string }
export interface Marked {
  edits: Edit[]
  messages: string[]
  /** Where the component's script begins, if it has one. */
  script?: number
}

/** Attributes, and props of our own components, that hold words to read or to hear. */
const WORDS = new Set(['aria-label', 'aria-description', 'label', 'title', 'placeholder', 'alt', 'heading', 'advice', 'about', 'source', 'approve'])
/** Names in our own code that always hold such words. */
const NAMED = new Set(['label', 'title', 'about', 'heading', 'advice'])
/** Tags that can stand inside a sentence. */
const INLINE = new Set(['a', 'abbr', 'b', 'button', 'cite', 'code', 'em', 'i', 'kbd', 'mark', 'q', 'small', 'span', 'strong', 'time'])
const UNTOUCHED = new Set(['style', 'script', 'textarea', 'pre', 'svg'])

/** Two letters in a row, so that "×" or "3 / 4" is not taken for a sentence. {1} has none. */
export const hasWords = (text: string): boolean => /\p{L}{2}/u.test(text.replace(/<\/?\d+\/?>/g, ''))
const squeeze = (text: string): string => text.replace(/\s+/g, ' ')
const quote = (text: string): string => `'${text.replace(/[\\']/g, '\\$&').replace(/\n/g, '\\n')}'`

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && typeof (value as Node).type === 'string'
const childrenOf = (node: Node): Node[] =>
  Object.entries(node).flatMap(([key, value]) => (key === 'parent' || key === 'metadata' ? [] : Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : []))

/** Sanskrit and other passages that say what language they are in stay as they are. */
const hasLanguage = (node: Node): boolean => ((node.attributes as Node[] | undefined) ?? []).some((one) => one.type === 'Attribute' && one.name === 'lang')

export function markWords(code: string, filename?: string): Marked {
  const root = parse(code, { modern: true, ...(filename && { filename }) }) as AST.Root
  const edits: Edit[] = []
  const messages: string[] = []
  const found = (message: string) => { messages.push(message); return quote(message) }

  /** The code of an expression, with the English inside it looked up: {left ? 'Continue' : 'Start'}. */
  function expression(node: Node): string {
    const inner = wordsIn(node)
    let text = code.slice(node.start, node.end)
    for (const { start, end, text: put } of inner.toSorted((a, b) => b.start - a.start)) {
      text = text.slice(0, start - node.start) + put + text.slice(end - node.start)
    }
    return text
  }

  function template(node: Node): string {
    const values = node.expressions as Node[]
    const quasis = node.quasis as { value: { cooked: string } }[]
    const message = quasis.map(({ value }, i) => value.cooked + (i < values.length ? `{${i + 1}}` : '')).join('')
    return `t__(${[found(message), ...values.map(expression)].join(', ')})`
  }

  /** English in an expression that ends up on the page. What is compared, or handed to a function, does not. */
  function wordsIn(node: Node): Edit[] {
    const whole = (text: string) => [{ start: node.start, end: node.end, text }]
    switch (node.type) {
      case 'Literal':
        return typeof node.value === 'string' && hasWords(node.value) ? whole(`t__(${found(node.value)})`) : []
      case 'TemplateLiteral':
        if ((node.quasis as { value: { cooked: string } }[]).some(({ value }) => hasWords(value.cooked))) return whole(template(node))
        return (node.expressions as Node[]).flatMap(wordsIn)
      case 'ConditionalExpression':
        return [node.consequent, node.alternate].flatMap((part) => wordsIn(part as Node))
      case 'LogicalExpression':
        return [node.left, node.right].flatMap((part) => wordsIn(part as Node))
      case 'BinaryExpression':
        return node.operator === '+' ? [node.left, node.right].flatMap((part) => wordsIn(part as Node)) : []
      case 'Identifier':
        return NAMED.has(node.name as string) ? whole(`t__(${code.slice(node.start, node.end)})`) : []
      case 'MemberExpression':
        return !node.computed && NAMED.has((node.property as Node).name as string) ? whole(`t__(${code.slice(node.start, node.end)})`) : []
      default:
        return []
    }
  }

  function attribute(node: Node) {
    if (node.type !== 'Attribute') return
    const value = node.value as Node | Node[] | true
    if (value === true) return
    if (!Array.isArray(value)) {
      const inside = value.expression as Node
      if (!WORDS.has(node.name as string)) return
      // {title} is short for title={title}.
      const short = code[node.start] === '{'
      edits.push(...wordsIn(inside).map((edit) => (short ? { start: node.start, end: node.end, text: `${node.name as string}={${edit.text}}` } : edit)))
      return
    }
    if (!WORDS.has(node.name as string)) return
    const first = value[0]
    if (value.length === 1 && first?.type === 'ExpressionTag') return void edits.push(...wordsIn(first.expression as Node))
    if (!value.some((part) => part.type === 'Text' && hasWords(part.data as string))) return
    const values: string[] = []
    const message = value.map((part) => (part.type === 'Text' ? (part.data as string) : `{${values.push(expression(part.expression as Node))}}`)).join('')
    edits.push({ start: node.start, end: node.end, text: `${node.name as string}={t__(${[found(squeeze(message)), ...values].join(', ')})}` })
  }

  const isSentence = (nodes: Node[]) => nodes.some((node) => node.type === 'Text' && hasWords(node.data as string))
  const isInline = (node: Node) =>
    node.type === 'RegularElement' && INLINE.has(node.name as string) && !hasLanguage(node) &&
    ((node.fragment as Node).nodes as Node[]).some((child) => child.type === 'ExpressionTag' || child.type === 'Text')

  function sentence(nodes: Node[]) {
    // Pictures, fields and blocks at either end are not part of the sentence.
    const isPart = (node: Node) => node.type === 'Text' || node.type === 'ExpressionTag' || isInline(node)
    let [from, to] = [0, nodes.length]
    const isOutside = (node: Node) => !isPart(node) || (node.type === 'Text' && !(node.data as string).trim())
    while (from < to && isOutside(nodes[from]!)) from++
    while (to > from && isOutside(nodes[to - 1]!)) to--
    // They can hold sentences of their own.
    ;[...nodes.slice(0, from), ...nodes.slice(to)].forEach(visit)

    let message = ''
    let tags = 0
    const values: string[] = []
    /** Stretches of text and values between two tags. */
    const pieces: { start: number; end: number }[] = []
    let open: { start: number; end: number } | undefined
    const close = () => {
      pieces.push(open ?? { start: -1, end: -1 })
      open = undefined
    }
    const add = (list: Node[]) => {
      for (const node of list) {
        if (node.type === 'Comment') continue
        if (node.type === 'Text' || node.type === 'ExpressionTag') {
          const spoken = node.type === 'ExpressionTag' ? (node.expression as Node) : undefined
          message += !spoken ? (node.data as string) : typeof spoken.value === 'string' ? spoken.value : `{${values.push(expression(spoken))}}`
          open = { start: open?.start ?? node.start, end: node.end }
          continue
        }
        close()
        const tag = ++tags
        if (isInline(node)) {
          ;((node.attributes as Node[]) ?? []).forEach(attribute)
          message += `<${tag}>`
          add((node.fragment as Node).nodes as Node[])
          close()
          message += `</${tag}>`
        } else {
          message += `<${tag}/>`
          visit(node)
        }
      }
    }
    add(nodes.slice(from, to))
    close()

    message = squeeze(message)
    const [, before, middle, after] = /^(\s*)(.*?)(\s*)$/s.exec(message) as unknown as [string, string, string, string]
    const key = found(middle)
    const rest = values.map((value) => `, ${value}`).join('')
    // Svelte drops plain space at the edge of a block, so a space written as {' '} stays written that way.
    const edge = (node: Node, space: string) => (space && node.type === 'ExpressionTag' ? `{' '}` : space)
    pieces.forEach(({ start, end }, i) => {
      if (start < 0) return
      const call = pieces.length === 1 ? `t__(${key}${rest})` : `part__(${key}, ${i}${rest})`
      // The spaces at the ends of the sentence stay outside it.
      edits.push({ start, end, text: `${i === 0 ? edge(nodes[from]!, before) : ''}{${call}}${i === pieces.length - 1 ? edge(nodes[to - 1]!, after) : ''}` })
    })
  }

  function visit(node: Node) {
    if (node.type === 'Fragment') {
      const nodes = node.nodes as Node[]
      if (isSentence(nodes)) return sentence(nodes)
      return nodes.forEach(visit)
    }
    if (node.type === 'ExpressionTag') return void edits.push(...wordsIn(node.expression as Node))
    if (node.type === 'Text' || node.type === 'Comment') return
    if (UNTOUCHED.has(node.name as string)) return
    if (hasLanguage(node) && node.type === 'RegularElement') return
    ;((node.attributes as Node[] | undefined) ?? []).forEach(attribute)
    // Blocks hold their parts under different names: consequent, alternate, body, fallback, pending, then, catch.
    for (const child of childrenOf(node)) if (child.type === 'Fragment') visit(child)
  }

  visit(root.fragment as unknown as Node)
  for (const script of [root.instance, root.module]) if (script) messages.push(...marked(script.content as unknown as Node))
  // t() can also stand in an expression of the markup.
  messages.push(...marked(root.fragment as unknown as Node))
  const script = root.instance && (root.instance.content as unknown as Node).start
  return { edits, messages: [...new Set(messages)], ...(script !== null && { script }) }
}

/** The English of every t('…') and t`…` that somebody wrote by hand, and of { label: '…' }. */
function marked(node: Node): string[] {
  const own: string[] = []
  const { callee, arguments: given, tag, quasi } = node as unknown as { callee?: Node; arguments?: Node[]; tag?: Node; quasi?: Node }
  if (node.type === 'CallExpression' && callee?.name === 't' && typeof given?.[0]?.value === 'string') own.push(given[0].value)
  if (node.type === 'TaggedTemplateExpression' && tag?.name === 't') {
    own.push((quasi!.quasis as { value: { cooked: string } }[]).map(({ value }, i, all) => value.cooked + (i < all.length - 1 ? `{${i + 1}}` : '')).join(''))
  }
  if (node.type === 'Property') {
    const { key, value } = node as unknown as { key: Node; value: Node }
    if (NAMED.has(String(key.name ?? key.value))) own.push(...plain(value))
  }
  return [...own, ...childrenOf(node).flatMap(marked)]
}

const plain = (node: Node): string[] =>
  node.type === 'ConditionalExpression' ? [node.consequent, node.alternate].flatMap((part) => plain(part as Node))
  : node.type === 'Literal' && typeof node.value === 'string' && hasWords(node.value) ? [node.value]
  : []

/** The same for a .ts file, which is read as the script of a component. */
export const markedInScript = (code: string): string[] => markWords(`<script lang="ts">${code}</script>`).messages

/** Every sentence and capitalised word in a file of texts, such as the steps of a guide, that is shown with t(). */
export function sentencesIn(code: string): string[] {
  const root = parse(`<script lang="ts">${code}</script>`, { modern: true }) as AST.Root
  const found = (node: Node, inside: string | undefined): string[] => {
    if (node.type.startsWith('Import') || node.type.startsWith('TS') && !node.expression) return []
    if (node.type === 'Literal') return typeof node.value === 'string' && inside !== 'href' && hasWords(node.value) && /^[^#]*( |^\p{Lu})/u.test(node.value) ? [node.value] : []
    if (node.type === 'Property') return found(node.value as Node, String((node.key as Node).name ?? (node.key as Node).value))
    return childrenOf(node).flatMap((child) => found(child, inside))
  }
  return found(root.instance!.content as unknown as Node, undefined)
}
