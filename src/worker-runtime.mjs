import {orderRoute} from './order-service.mjs';
const imageHosts=new Set(['ae-pic-a1.aliexpress-media.com','cdn.shopify.com']);
const safeImage=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&imageHosts.has(u.hostname)?u.href:null}catch{return null}};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const maxShareBytes=4*1024*1024;
async function shareImage(request,product,headers){const source=safeImage(product?.image);if(!source)return new Response('Not found',{status:404,headers});try{const upstream=await fetch(source,{method:request.method,redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Accept:'image/jpeg,image/png,image/webp'}});const type=(upstream.headers.get('content-type')||'').split(';')[0].toLowerCase();if(!upstream.ok||!['image/jpeg','image/png','image/webp'].includes(type)||Number(upstream.headers.get('content-length'))>maxShareBytes)throw Error('invalid photo');const h={...headers,'Content-Type':type,'Cache-Control':'public, max-age=3600'};if(request.method==='HEAD')return new Response(null,{headers:h});const reader=upstream.body.getReader(),chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxShareBytes){await reader.cancel();throw Error('large photo')}chunks.push(value)}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}return new Response(bytes,{headers:h})}catch{return new Response('Image unavailable',{status:502,headers})}}
const contentTypes={html:'text/html',css:'text/css',mjs:'text/javascript',json:'application/json',webmanifest:'application/manifest+json'};
export function createWorker(assets,release){
 const catalog=JSON.parse(assets['/catalog.json']);
 return {async fetch(request,env={}){
  const url=new URL(request.url);const path=url.pathname;
  if(path.startsWith('/api/orders'))return (await orderRoute(request,env,catalog))||new Response('Not found',{status:404});
  const key=path==='/'?'/index.html':path;
  const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",'Cache-Control':'no-cache','X-SC-Commit':release};
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  if(path==='/api/share-image')return shareImage(request,catalog.products.find(p=>p.id===url.searchParams.get('product')),headers);
  if(!Object.hasOwn(assets,key))return new Response('Not found',{status:404,headers});
  if(/^\/icon-(180|192|512)\.png$/.test(key)){const content=request.method==='HEAD'?null:Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0));return new Response(content,{headers:{...headers,'Content-Type':'image/png','Cache-Control':'public, max-age=3600'}})}
  if(key==='/size-guide.webp'||/^\/editorial\/(hero|bra|briefs|lingerie|cotton|soft|daily|lace)\.webp$/.test(key)){
    const content=request.method==='HEAD'?null:Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0));
    return new Response(content,{headers:{...headers,'Content-Type':'image/webp','Cache-Control':'public, max-age=3600'}});
  }
  let body=assets[key];if(key==='/index.html'&&url.searchParams.has('product')){const item=catalog.products.find(p=>p.id===url.searchParams.get('product'));const image=safeImage(item?.image);if(item&&image){const title=esc(item.name+' | 全球优选'),price=item.currency==='USD'&&Number.isFinite(item.price)&&item.price>0?'US$'+item.price.toFixed(2):'';const shareUrl=new URL('/',url.origin);shareUrl.searchParams.set('product',item.id);const tags='<meta property="og:type" content="product"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+esc(price)+'"><meta property="og:image" content="'+esc(image)+'"><meta property="og:url" content="'+esc(shareUrl.href)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+esc(image)+'">';body=body.replace('</head>',tags+'</head>').replace(/<title>[^<]*<\/title>/,'<title>'+title+'</title>')}}
  return new Response(request.method==='HEAD'?null:body,{headers:{...headers,'Content-Type':contentTypes[key.split('.').pop()]+'; charset=utf-8'}});
 }};
}
