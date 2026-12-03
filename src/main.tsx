import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import '@fontsource/quattrocento-sans/latin-400.css'
import '@fontsource/quattrocento-sans/latin-700.css'
import '@fontsource/quattrocento/latin-400.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
