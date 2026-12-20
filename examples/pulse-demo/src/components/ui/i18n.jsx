import { createContext, useContext, useEffect, useMemo, useState } from 'react'

/**
 * i18n.jsx: tiny content + language layer, no dependencies.
 * All page copy lives in content/<lang>.json (see templates/content/). Components
 * read it with useContent(); nothing is hard-coded in JSX.
 *
 *   <I18nProvider dictionaries={{ en, es }}> <App/> </I18nProvider>
 *   const c = useContent()            // the active language's object
 *   <LangSwitch />                    // EN / ES buttons
 *
 * Language order: ?lang=xx, then saved choice, then browser language, then the
 * first dictionary. Sets <html lang>.
 * SEO limit: this switches text client-side on one URL. Search engines index
 * one language per URL, so for ranking in several languages use real
 * /es/... routes (render the provider with a lang from the path) and prerender each.
 */

const Ctx = createContext(null)

function pick(langs) {
  const q = new URLSearchParams(window.location.search).get('lang')
  let saved = null
  try { saved = localStorage.getItem('lang') } catch { /* private mode */ }
  const nav = (navigator.language || '').slice(0, 2)
  return [q, saved, nav].find((l) => l && langs.includes(l)) || langs[0]
}

export function I18nProvider({ dictionaries, children }) {
  const langs = Object.keys(dictionaries)
  const [lang, setLang] = useState(() => pick(langs))
  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem('lang', lang) } catch { /* private mode */ }
  }, [lang])
  const value = useMemo(() => ({ lang, setLang, langs, content: dictionaries[lang] }), [lang, dictionaries])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useContent = () => useContext(Ctx).content
export const useLang = () => useContext(Ctx)

export function LangSwitch() {
  const { lang, setLang, langs } = useLang()
  if (langs.length < 2) return null
  return (
    <div className="langs" role="group" aria-label="Language">
      {langs.map((l) => (
        <button key={l} type="button" aria-pressed={l === lang} onClick={() => setLang(l)} lang={l}>{l}</button>
      ))}
    </div>
  )
}
