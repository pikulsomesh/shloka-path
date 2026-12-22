import { mount, unmount } from 'svelte'
import { playerSession } from '../player/session.svelte'
import { recordedVerse } from '../player/source'
import { deviceVoice } from './device-voice.svelte'
import VoiceOffer from './VoiceOffer.svelte'

let open: object | undefined

/** Must follow a tap. It never comes up while a list is playing. `verse` is the id of what the listener wanted to hear. */
export function offerVoice(verse = ''): void {
  if (open) return
  const play = () => {
    const item = recordedVerse(verse)
    if (item) playerSession().startLesson(item)
  }
  const shown = mount(VoiceOffer, {
    target: document.body,
    props: {
      verse,
      play,
      onclose: () => {
        open = undefined
        void unmount(shown)
      },
    },
  })
  open = shown
}

/** The page opened itself again to go on with a download, so the question is where it was. */
export function goOn(): void {
  if (!deviceVoice.possible) return
  const resuming = deviceVoice.resuming
  deviceVoice.startUp()
  if (resuming !== undefined) offerVoice(resuming)
}
