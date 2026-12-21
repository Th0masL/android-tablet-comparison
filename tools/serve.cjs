// The local preview exposes the same six files as GitHub Pages.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const files = {
  'index.html':'text/html',
  'app.js':'text/javascript',
  'catalog.js':'text/javascript',
  'tokens.css':'text/css',
  'styles.css':'text/css',
  'tablets.json':'application/json'
};

function createServer(root=path.resolve(__dirname,'..'),prefix='/') {
  return http.createServer(async (req,res)=>{
    const pathname=req.url.split('?')[0];
    const name=pathname.slice(prefix.length)||'index.html';
    if(!pathname.startsWith(prefix) || !Object.hasOwn(files,name)) return res.writeHead(404).end();
    try {
      const file=path.join(root,name);
      if(!(await fs.lstat(file)).isFile()) return res.writeHead(404).end();
      const content=await fs.readFile(file);
      res.setHeader('Content-Type',files[name]+'; charset=utf-8');
      res.end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
}

if(require.main===module){
  createServer().listen(8000,'127.0.0.1',()=>console.log('Open http://127.0.0.1:8000/'));
}
module.exports={createServer};
