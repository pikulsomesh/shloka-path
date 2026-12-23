/** Opens a dialog that is taken off the page when it closes. What had the focus before then gets it back. */
export function openDialog(dialog: HTMLDialogElement, beside = false): void {
  const before = document.activeElement
  if (beside) dialog.show()
  else dialog.showModal()
  dialog.focus({ preventScroll: true }) // Otherwise the first link or button inside is highlighted.
  if (before instanceof HTMLElement) dialog.addEventListener('close', () => giveBack(before, dialog))
}

/**
 * Browsers do this themselves for a dialog over the page. But for a moment after it closes, Safari can still take the page
 * for covered, and then nothing on it accepts the focus. So this asks again with each new frame, for up to half a second.
 */
function giveBack(before: HTMLElement, dialog: HTMLDialogElement, frames = 30): void {
  const { activeElement } = document
  const nowhere = !activeElement || activeElement === document.body || dialog.contains(activeElement)
  if (!nowhere || !before.isConnected || frames === 0) return
  before.focus({ preventScroll: true })
  if (document.activeElement !== before) requestAnimationFrame(() => giveBack(before, dialog, frames - 1))
}
