import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { I18nProvider } from './components/ui/i18n'
import en from './content/en.json'
import es from './content/es.json'
import FullPage from './FullPage.jsx'
// Multi-page site instead? Swap FullPage for: import MultiPage from './MultiPage.jsx'
// Dev-only preview: lazy so its recipes (and Rapier's WASM) never reach the production bundle.
const RecipeLab = lazy(() => import('./RecipeLab.jsx'))

const lab = new URLSearchParams(window.location.search).has('recipe')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider dictionaries={{ en, es }}>{lab ? <Suspense fallback={null}><RecipeLab /></Suspense> : <FullPage />}</I18nProvider>
  </StrictMode>
)
