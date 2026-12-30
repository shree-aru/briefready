import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./out/',import.meta.url))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain; charset=utf-8'}
createServer(async(req,res)=>{
 try {
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 const file=resolve(root,'.'+(name==='/'?'/index.html':name))
 if(!file.startsWith(resolve(root)+sep)||!['HEAD','GET'].includes(req.method))throw Error()
 const data=await readFile(file)
 res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'})
 res.end(req.method==='HEAD'?undefined:data)
 }catch{res.writeHead(404);res.end()}
}).listen(4173,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4173 in your browser. Press Ctrl+C to stop.'))
