import { mount } from 'svelte'
import './fonts.css'
import './app.css'
import App from './App.svelte'

const target = document.getElementById('app')!
target.replaceChildren()
mount(App, { target })
