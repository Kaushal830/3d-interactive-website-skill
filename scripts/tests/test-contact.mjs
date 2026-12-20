// Contact handler tests: mocked Resend, no network, no real email.
// Run: node scripts/tests/test-contact.mjs
import handler from '../../templates/server/contact-handler.js'
const env = { RESEND_API_KEY:'test-key', CONTACT_TO:'owner@example.com', CONTACT_FROM:'Studio <hi@example.com>', ALLOWED_ORIGIN:'https://site.example' }
let calls=[]
globalThis.fetch = async (url, opts) => { calls.push({url, opts}); return { ok:true, status:200 } }
const req = (body, headers={}) => new Request('https://site.example/api/contact', { method:'POST', headers:{'content-type':'application/json', origin:'https://site.example', ...headers}, body: JSON.stringify(body) })
const good = { name:'Ada <b>', email:'ada@example.com', message:'Hello <script>x</script>\nline2', company:'', t:5000 }
let fails=0; const check=(name,cond)=>{ console.log((cond?'PASS':'FAIL')+' '+name); if(!cond) fails++ }
let r = await handler(new Request('https://x/api',{method:'OPTIONS',headers:{origin:'https://site.example'}}), env)
check('OPTIONS 204 + CORS', r.status===204 && r.headers.get('access-control-allow-origin')==='https://site.example')
r = await handler(new Request('https://x/api',{method:'GET'}), env); check('GET 405', r.status===405)
r = await handler(req(good,{origin:'https://evil.example'}), env); check('bad origin 403, no upstream call', r.status===403 && calls.length===0)
r = await handler(req({...good, company:'spam'}), env); check('honeypot silent 200, no send', r.status===200 && calls.length===0)
r = await handler(req({...good, t:100}), env); check('too-fast silent 200, no send', r.status===200 && calls.length===0)
r = await handler(req({...good, email:'nope'}), env); check('invalid email 422', r.status===422 && calls.length===0)
r = await handler(req(good), {...env, RESEND_API_KEY:''}); check('not configured 500', r.status===500 && calls.length===0)
r = await handler(req(good), env)
const sent = JSON.parse(calls[0].opts.body)
check('success 200, one Resend call', r.status===200 && calls.length===1 && calls[0].url==='https://api.resend.com/emails')
check('payload to/from/reply_to', sent.to[0]==='owner@example.com' && sent.reply_to==='ada@example.com')
check('HTML escaped', sent.html.includes('&lt;script&gt;') && !sent.html.includes('<script>') && sent.html.includes('Ada &lt;b&gt;'))
globalThis.fetch = async () => ({ ok:false, status:500 })
r = await handler(req(good), env); check('upstream failure 502', r.status===502)
console.log(fails? fails+' FAILURES':'ALL CONTACT TESTS PASS'); process.exit(fails?1:0)
