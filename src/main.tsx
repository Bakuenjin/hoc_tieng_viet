import '@fontsource/lexend/400.css'
import '@fontsource/lexend/500.css'
import '@fontsource/lexend/600.css'
import '@fontsource/playwrite-vn/300.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './tokens.css'
import './styles.css'
import { speaking } from './lib/audio'
import { keepFresh } from './lib/fresh'
import { watchKeyboard } from './lib/keyboard'
import { saved, saves } from './lib/store'
import { App } from './ui/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

watchKeyboard()
keepFresh({ saves, saved, speaking })
