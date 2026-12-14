/* Private static preview with the same base path and file compression as a web host. */
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),port=Number(process.argv[2]||8026);
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png',
  '.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/'||pathname==='/roster'){res.writeHead(302,{Location:'/roster/'});return res.end()}
  const file=pathname.slice('/roster/'.length)||'index.html',mime=types[path.extname(file)];
  if(!pathname.startsWith('/roster/')||!mime||!/^[\w-]+\.[a-z0-9]+$/.test(file)||
     !fs.existsSync(path.join(root,file))){res.writeHead(404);return res.end()}
  const headers={'Content-Type':mime,'Cache-Control':'no-cache','Vary':'Accept-Encoding'};
  const compress=/text|javascript|svg|json/.test(mime)&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
  if(compress)headers['Content-Encoding']='gzip';
  res.writeHead(200,headers);
  if(req.method==='HEAD')return res.end();
  const stream=fs.createReadStream(path.join(root,file));
  stream.on('error',()=>res.destroy());
  (compress?stream.pipe(zlib.createGzip()):stream).pipe(res);
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/roster/'));
