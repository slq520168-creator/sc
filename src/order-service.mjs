import {selectOrderLine} from './catalog-publish.mjs';
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const emailOK=s=>typeof s==='string'&&s.length<255&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const hex=bytes=>[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const newId=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
export async function orderRoute(request,env,catalog,now=Date.now()){
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/orders'))return null;
 const open=env.SC_ORDER_ENABLED==='1'&&!!env.SC_DB&&catalog.products.some(p=>Array.isArray(p.variants)&&p.variants.length);
 if(url.pathname==='/api/orders/status'&&request.method==='GET')return response({open});
 // No paid order or customer data collection while sale gate is closed.
 if(!open)return response({error:'暂未开放下单'},503);
 if(url.pathname!=='/api/orders'||request.method!=='POST')return response({error:'Not found'},404);
 if(request.headers.get('Origin')!==url.origin||!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return response({error:'Invalid request'},403);
 if(Number(request.headers.get('Content-Length')||0)>4096)return response({error:'请求过大'},413);const reader=request.body?.getReader();if(!reader)return response({error:'缺少请求内容'},400);let bytes=0,chunks=[];try{for(;;){const x=await reader.read();if(x.done)break;bytes+=x.value.length;if(bytes>4096){await reader.cancel();return response({error:'请求过大'},413)}chunks.push(x.value)}}catch{return response({error:'请求读取失败'},400)};const text=await new Blob(chunks).text();
 try{
  const b=JSON.parse(text);
  if(!emailOK(b.email)||b.consent!==true||typeof b.requestId!=='string'||!/^[a-f0-9-]{20,64}$/i.test(b.requestId))return response({error:'请提供有效邮箱并确认订单信息'},400);
  const line=selectOrderLine(catalog,b,now);
  const email=b.email.trim().toLowerCase();
  const key=await hash(email+'\n'+b.requestId);
  const payload=JSON.stringify(line);const fingerprint=await hash(payload);
  const db=env.SC_DB;
  const number='SC'+newId().toUpperCase();
  // This is a real, unpaid order request. Do not present it as payment or confirmed shipment.
  await db.prepare('INSERT INTO sc_orders (id,request_key,request_hash,email,items_json,total_cents,currency,status,created_at) VALUES (?,?,?,?,?,?,?,\'awaiting_confirmation\',?) ON CONFLICT(request_key) DO NOTHING').bind(number,key,fingerprint,email,payload,line.totalCents,line.currency,new Date(now).toISOString()).run();
  const row=await db.prepare('SELECT id,request_hash,total_cents,currency,status FROM sc_orders WHERE request_key=?').bind(key).first();
  if(!row||row.request_hash!==fingerprint)return response({error:'重复请求内容不一致'},409);
  return response({id:row.id,totalCents:row.total_cents,currency:row.currency,status:row.status},201);
 }catch(e){return response({error:e.message?.includes('商品')||e.message?.includes('库存')?e.message:'订单暂不能提交'},400)}
}
