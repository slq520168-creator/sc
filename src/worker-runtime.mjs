import {orderRoute} from './order-service.mjs';
const contentTypes={html:'text/html',css:'text/css',mjs:'text/javascript',json:'application/json',webmanifest:'application/manifest+json'};
export function createWorker(assets,release){
 const catalog=JSON.parse(assets['/catalog.json']);
 return {async fetch(request,env={}){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/orders'))return (await orderRoute(request,env,catalog))||new Response('Not found',{status:404});
  const key=path==='/'?'/index.html':path;
  const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",'Cache-Control':'no-cache','X-SC-Commit':release};
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  if(!Object.hasOwn(assets,key))return new Response('Not found',{status:404,headers});
  if(/^\/icon-(180|192|512)\.png$/.test(key)){const content=request.method==='HEAD'?null:Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0));return new Response(content,{headers:{...headers,'Content-Type':'image/png','Cache-Control':'public, max-age=3600'}})}
  if(key==='/size-guide.webp'||/^\/editorial\/(hero|bra|briefs|lingerie|cotton|soft|daily|lace)\.webp$/.test(key)){
    const content=request.method==='HEAD'?null:Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0));
    return new Response(content,{headers:{...headers,'Content-Type':'image/webp','Cache-Control':'public, max-age=3600'}});
  }
  return new Response(request.method==='HEAD'?null:assets[key],{headers:{...headers,'Content-Type':contentTypes[key.split('.').pop()]+'; charset=utf-8'}});
 }};
}
