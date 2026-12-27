import { createServer } from 'node:http';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
const root=resolve('dist'); const port=Number(process.env.PORT||3000);
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
createServer((req,res)=>{let path;try{path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);return res.end()}let target=resolve(root,'.'+path);if(target!==root&&!target.startsWith(root+'/')){res.writeHead(403);return res.end()}try{if(statSync(target).isDirectory())target=join(target,'index.html');res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(readFileSync(target))}catch{res.writeHead(404);res.end('Not found')}}).listen(port,'0.0.0.0',()=>console.log(`Serving at http://localhost:${port}`));
