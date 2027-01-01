import '@fontsource/lexend/400.css'
import '@fontsource/lexend/500.css'
import '@fontsource/lexend/600.css'
import '@fontsource/playwrite-de-grund/300.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './tokens.css'
import './styles.css'
import { CHAPTERS } from './content/index'
import { speaking } from './lib/audio'
import { keepFresh } from './lib/fresh'
import { watchKeyboard } from './lib/keyboard'
import { speak } from './lib/lang'
import { current, loaded, saved, saves } from './lib/store'
import { settled, startSync } from './lib/sync'
import { App } from './ui/App'

// The language has to be there before the first word is. Should its file be missing, the app goes on in English.
void loaded
  .then(() => speak(current().settings.lang, CHAPTERS))
  .catch(() => {})
  .then(() =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )

watchKeyboard()
void startSync()
// A new version waits for what is on its way to the server, and then for what that brought.
keepFresh({ saves, saved: () => settled().then(saved), speaking })
