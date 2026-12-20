import { useEffect } from 'react'

/**
 * Seo: per-page title, description, canonical, Open Graph, Twitter card and
 * JSON-LD, written into <head> on mount and on route change. Googlebot runs
 * JS, but other crawlers and link-preview bots do not, so ALSO prerender the
 * HTML (scripts/prerender.py) so these tags exist in the served file.
 *
 *   <Seo title="Studio | Liquid chrome objects" description="..." path="/work"
 *        image="/og.webp" jsonLd={organizationLd({ name: 'Studio', url: SITE })} />
 *
 * SITE = import.meta.env.VITE_SITE_URL (e.g. https://example.com, no trailing slash).
 */

const SITE = (import.meta.env?.VITE_SITE_URL || '').replace(/\/$/, '')

function setMeta(attr, key, value) {
  if (!value) return
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

export function organizationLd({ name, url = SITE, logo, sameAs = [] }) {
  return { '@context': 'https://schema.org', '@type': 'Organization', name, url, ...(logo && { logo }), ...(sameAs.length && { sameAs }) }
}

export default function Seo({ title, description, path = '/', image = '/og.webp', type = 'website', jsonLd, noindex = false }) {
  useEffect(() => {
    const url = SITE + path
    const img = image.startsWith('http') ? image : SITE + image
    document.title = title
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large')
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', img)
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', img)
    let link = document.head.querySelector('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'canonical'
      document.head.appendChild(link)
    }
    link.href = url
    let ld = document.getElementById('seo-jsonld')
    if (jsonLd) {
      if (!ld) {
        ld = document.createElement('script')
        ld.id = 'seo-jsonld'
        ld.type = 'application/ld+json'
        document.head.appendChild(ld)
      }
      ld.textContent = JSON.stringify(jsonLd)
    } else ld?.remove()
  }, [title, description, path, image, type, jsonLd, noindex])
  return null
}
