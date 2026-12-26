const http=require('node:http'),fs=require('node:fs'),game=require('./engine')();
const page=fs.readFileSync(__dirname+'/index.html'),links=fs.readFileSync(__dirname+'/assetlinks.json'),limits=new Map();
setInterval(()=>{game.sweep();limits.clear()},60000).unref();
http.createServer((req,res)=>{
 const path=req.url.split('?')[0];
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Access-Control-Allow-Headers','X-Bingo');
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='OPTIONS')return res.writeHead(204).end();
 if(path==='/health')return res.end('BINGO3');
 if(path==='/room'&&req.method==='POST'){
  res.setHeader('Content-Type','application/json');
  try{
   const q=JSON.parse(decodeURIComponent(req.headers['x-bingo']));
   const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1);
   const count=(limits.get(ip)||0)+(['quick','create'].includes(q.op)?40:1);
   limits.set(ip,count);if(count>4500)return res.writeHead(429).end();
   return res.end(JSON.stringify(game.request(q)))
  }catch{return res.writeHead(400).end()}
 }
 if(path==='/.well-known/assetlinks.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(links);
 if(path==='/'||/^\/(sala|web)\/\d{6}$/.test(path))return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer'}).end(page);
 res.writeHead(404).end()
}).listen(process.env.PORT||3000,'0.0.0.0')
