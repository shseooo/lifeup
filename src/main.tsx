import '@fontsource-variable/hahmlet'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import './ui/styles.css'

registerSW({ immediate: true })
// Ask the browser not to evict our only copy of the data.
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
