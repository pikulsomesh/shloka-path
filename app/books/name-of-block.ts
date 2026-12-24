/** The number of a verse, or its place in the chapter where it has none. Some books print a number twice: the second one is "21-2". */
export function nameOfBlock(blocks: { number?: string }[], i: number): string {
  const { number } = blocks[i]!
  if (!number) return `x${i}`
  const time = blocks.slice(0, i + 1).filter((block) => block.number === number).length
  return time === 1 ? number : `${number}-${time}`
}
