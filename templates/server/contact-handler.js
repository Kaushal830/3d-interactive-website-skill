/**
 * contact-handler.js: the backend for <ContactForm endpoint="/api/contact" />.
 * One Web-standard function (Request in, Response out) so the same file runs on
 * Cloudflare Workers, Vercel/Netlify Edge, Deno Deploy and Bun/Node 18+.
 * It validates, drops bots, checks the origin and emails you through Resend.
 *
 * Env (set on the host, never in the client bundle):
 *   RESEND_API_KEY   from resend.com
 *   CONTACT_TO       where messages go
 *   CONTACT_FROM     a verified sender, e.g. "Studio <hello@yourdomain.com>"
 *   ALLOWED_ORIGIN   e.g. https://yourdomain.com  (blocks other sites posting here)
 *
 * Adapters:
 *   Cloudflare Worker:  export default { fetch: (req, env) => handler(req, env) }
 *   Vercel (edge):      export const config = { runtime: 'edge' }
 *                       export default (req) => handler(req, process.env)
 *   Netlify:            export default (req) => handler(req, Netlify.env.toObject())
 *
 * Not included: rate limiting. Add your host's (Cloudflare Rate Limiting, Vercel
 * Firewall) or a Turnstile/hCaptcha check if you get abuse.
 */

const json = (body, status = 200, origin) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      ...(origin && { 'access-control-allow-origin': origin, vary: 'origin' }),
    },
  })

const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default async function handler(request, env) {
  const origin = request.headers.get('origin') || ''
  const allowed = env.ALLOWED_ORIGIN
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': allowed || origin,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
        vary: 'origin',
      },
    })
  }
  if (request.method !== 'POST') return json({ error: 'method' }, 405)
  if (allowed && origin !== allowed) return json({ error: 'origin' }, 403)

  const len = Number(request.headers.get('content-length') || 0)
  if (len > 20_000) return json({ error: 'too large' }, 413)

  let data
  try {
    data = await request.json()
  } catch {
    return json({ error: 'bad json' }, 400, allowed)
  }

  const name = String(data.name || '').trim().slice(0, 120)
  const email = String(data.email || '').trim().slice(0, 200)
  const message = String(data.message || '').trim().slice(0, 5000)

  // Bots: honeypot filled, or submitted faster than a human can type.
  if (data.company || (Number(data.t) || 0) < 800) return json({ ok: true }, 200, allowed)

  if (name.length < 2 || !EMAIL.test(email) || message.length < 5) return json({ error: 'invalid' }, 422, allowed)
  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) return json({ error: 'not configured' }, 500, allowed)

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      reply_to: email,
      subject: `New message from ${name}`,
      html: `<p><strong>${escapeHtml(name)}</strong> &lt;${escapeHtml(email)}&gt;</p><p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`,
      text: `${name} <${email}>\n\n${message}`,
    }),
  })
  if (!res.ok) return json({ error: 'upstream' }, 502, allowed)
  return json({ ok: true }, 200, allowed)
}
