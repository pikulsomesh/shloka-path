/** Offers a file to the phone's share sheet, or saves it. */
export async function sendFile(name: string, text: string): Promise<'shared' | 'saved' | 'closed'> {
  const file = new File([text], name, { type: name.endsWith('.txt') ? 'text/plain' : 'application/json' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'closed'
    }
  }
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return 'saved'
}
