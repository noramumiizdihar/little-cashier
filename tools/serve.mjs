import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
const root = resolve(process.cwd());
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
createServer((req,res)=>{
  try {
    const url = new URL(req.url,'http://localhost');
    const path = decodeURIComponent(url.pathname).replace(/^\/little-cashier(?=\/|$)/,'');
    const file = resolve(root, '.' + (path==='/' || path==='' ? '/index.html' : path));
    if (!file.startsWith(root + sep) || path.split('/').some(part=>part.startsWith('.'))) throw new Error('Path denied');
    if (!statSync(file).isFile()) throw new Error('Missing file');
    res.setHeader('Content-Type',types[extname(file)] ?? 'application/octet-stream');
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(Number(process.env.PORT ?? 3000),'0.0.0.0');
