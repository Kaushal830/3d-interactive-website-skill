// CMS fetch tests against a local server. Run: node scripts/tests/test-cms.mjs
import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const schema = JSON.parse(readFileSync(new URL('../../templates/content/en.json', import.meta.url),'utf8'))
let seenAuth=null
const srv = createServer((req,res)=>{
  seenAuth = req.headers.authorization||null
  if(req.url==='/ok'){ res.setHeader('content-type','application/json'); res.end(JSON.stringify(schema)) }
  else if(req.url==='/missing'){ const c=structuredClone(schema); delete c.chapters; res.setHeader('content-type','application/json'); res.end(JSON.stringify(c)) }
  else { res.statusCode=404; res.end('no') }
})
await new Promise(r=>srv.listen(4199,r))
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
const work = mkdtempSync(join(tmpdir(),'cms-test-'))
mkdirSync(join(work,'src/content'),{recursive:true})
writeFileSync(join(work,'src/content/en.json'), JSON.stringify(schema))
const run=(url,env={})=>new Promise(resolve=>execFile('node',[new URL('../fetch-content.mjs', import.meta.url).pathname,'es',url,'src/content/es.json'],{cwd:work,env:{...process.env,...env}},(e,so,se)=>resolve({code:e?e.code:0,out:so+se})))
let fails=0; const check=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n); if(!c)fails++}
let r=await run('http://localhost:4199/ok',{CONTENT_TOKEN:'sekret'})
check('valid CMS JSON written', r.code===0 && JSON.parse(readFileSync(join(work,'src/content/es.json'),'utf8')).chapters!==undefined)
check('bearer token sent', seenAuth==='Bearer sekret')
r=await run('http://localhost:4199/missing'); check('missing keys fail loudly', r.code===1 && /missing \d+ key/.test(r.out))
r=await run('http://localhost:4199/nope'); check('404 fails', r.code===1 && /fetch failed: 404/.test(r.out))
srv.close(); console.log(fails?fails+' FAILURES':'ALL CMS TESTS PASS'); process.exit(fails?1:0)
