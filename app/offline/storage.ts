export type Kept = 'kept' | 'may-be-cleared' | 'unknown'

async function check(ask: boolean): Promise<Kept> {
  try {
    const kept = (await navigator.storage.persisted()) || (ask && (await navigator.storage.persist()))
    return kept ? 'kept' : 'may-be-cleared'
  } catch {
    return 'unknown'
  }
}

/**
 * Asks the browser not to clear this site's data. Firefox shows a prompt, so call this from something
 * the learner did, such as saving audio or finishing a practice, and not when the page loads.
 */
export function keepData(): Promise<Kept> {
  return check(true)
}

/** Whether the browser has already agreed. Never asks. */
export function dataKept(): Promise<Kept> {
  return check(false)
}

/** Bytes used by this site and the most it may use, as estimated by the browser. */
export async function spaceUsed(): Promise<{ usage: number; quota: number } | undefined> {
  try {
    const { usage, quota } = await navigator.storage.estimate()
    return usage === undefined || quota === undefined ? undefined : { usage, quota }
  } catch {
    return undefined
  }
}
