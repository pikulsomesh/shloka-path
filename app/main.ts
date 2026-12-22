import { mount } from 'svelte'
import './fonts.css'
import './app.css'
import App from './App.svelte'
import { loadWordsSoon } from './lib/late-words'
import { followLanguage, languageReady } from './lib/language.svelte'

function start() {
  const target = document.getElementById('app')!
  target.replaceChildren()
  mount(App, { target })
  loadWordsSoon()
}

followLanguage()
const waiting = languageReady()
if (waiting) void waiting.then(start)
else start()
