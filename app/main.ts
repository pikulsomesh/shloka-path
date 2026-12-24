import { mount } from 'svelte'
import './fonts.css'
import './app.css'
import App from './App.svelte'
import { followLanguage, languageReady } from './lib/language.svelte'
import { readPreset, withoutPreset } from './lib/preset'
import { followLink, remembered } from './lib/settings.svelte'

function start() {
  const target = document.getElementById('app')!
  target.replaceChildren()
  mount(App, { target })
}

followLink(readPreset(location.search), remembered.size === 0)
// The link has been followed, so that a reload, or a copy of the address, does not ask for it again.
const address = withoutPreset(location.href)
if (address) history.replaceState(history.state, '', address)

followLanguage()
const waiting = languageReady()
if (waiting) void waiting.then(start)
else start()
