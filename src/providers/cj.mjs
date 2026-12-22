// CJ official dropship API, server/CLI only; no orders or payments are created.
const BASE='https://developers.cjdropshipping.com/api2.0/v1/';
export const categories=['内衣','内裤','情趣内衣'];
const text=v=>typeof v==='string'?v.trim():'';
export function classify(item){
 const title=[item.nameEn,item.productNameEn,item.productName].filter(Boolean).join(' ');
 const path=[item.categoryName,item.threeCategoryName,item.twoCategoryName,item.oneCategoryName].filter(Boolean).join(' ');
 const all=title+' '+path;
 if(/\b(?:toy|vibrator|dildo|lubricant|condom|bdsm|harness|swimwear|bikini|socks|stockings|shoes|children|kids|girls|boys|baby)\b|玩具|润滑|避孕|泳衣|童装|儿童|丝袜/i.test(all))return null;
 if(!/lingerie|underwear|underpants|panties|briefs|boxers?|bralette|\bbra\b|内衣|内裤|文胸|胸罩/i.test(all))return null;
 if(/sexy lingerie|erotic lingerie|babydoll|情趣内衣|情趣套装/i.test(title+' '+path))return '情趣内衣';
 if(/panties|underpants|briefs|\bboxers?\b|\bthong\b|内裤|底裤/i.test(title+' '+path))return '内裤';
 if(/lingerie|underwear|bralette|\bbra\b|内衣|文胸|胸罩/i.test(title+' '+path))return '内衣';
 return null;
}
export function https(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
function money(v){if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isFinite(n)&&n>0?n:null;}
function cnName(v){try{const a=JSON.parse(v);return Array.isArray(a)?a.map(text).find(Boolean):text(v)}catch{return text(v)}}
export function normalizeCJ(detail,inventory,checkedAt){
 if(!detail?.pid||String(detail.status)!=='3')return null;
 const category=classify(detail),name=cnName(detail.productName)||text(detail.productNameEn);
 const image=https(detail.bigImage);
 if(!category||!name||!image||!Array.isArray(detail.variants)||!Array.isArray(inventory?.variantInventories))return null;
 const stock=new Map(inventory.variantInventories.map(i=>[i.vid,i.inventory]));
 const variants=detail.variants.flatMap(v=>{
  const cost=money(v.variantSellPrice);const rows=stock.get(v.vid);
  if(!v.vid||!v.variantSku||!cost||!Array.isArray(rows))return [];
  const warehouses=rows.filter(r=>String(r.verifiedWarehouse)==='1'&&/^[A-Z]{2}$/.test(r.countryCode)&&Number.isInteger(r.totalInventory)&&r.totalInventory>0).map(r=>({country:r.countryCode,stock:r.totalInventory}));
  if(!warehouses.length)return [];
  return [{id:v.vid,sku:v.variantSku,option:text(v.variantKey)||text(v.variantNameEn),image:https(v.variantImage)||image,cost,currency:'USD',warehouses}];
 });
 if(!variants.length)return null;
 return {id:'cj:'+detail.pid,supplierId:detail.pid,supplierSku:text(detail.productSku),name,source:'CJdropshipping',category,image,images:[...new Set([image,...(Array.isArray(detail.productImageSet)?detail.productImageSet.map(https).filter(Boolean):[])])],variants,checkedAt,review:{imageRights:'pending',shipping:'pending',retailPrice:'pending',publish:false}};
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
export function createCJClient({apiKey,accessToken,fetchImpl=fetch,paceMs=1100}={}){
 let token=accessToken, last=0;
 async function request(path,params,body){
  const now=Date.now();if(last&&now-last<paceMs)await delay(paceMs-(now-last));last=Date.now();
  const url=new URL(path,BASE);if(params)for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  const response=await fetchImpl(url,{method:body?'POST':'GET',headers:{...(token?{'CJ-Access-Token':token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('CJ HTTP '+response.status);
  const j=await response.json();
  if(j.code!==200||j.result===false||j.success===false||j.data==null)throw new Error('CJ API '+String(j.code));
  return j.data;
 }
 return {async authenticate(){if(!token){if(!apiKey)throw new Error('需要 CJ API Key 或 Access Token');const data=await request('authentication/getAccessToken',null,{apiKey});if(!data.accessToken)throw new Error('CJ 未返回 Access Token');token=data.accessToken}},
 async search(keyword){const d=await request('product/listV2',{page:1,size:20,keyWord:keyword,features:'enable_category'});if(!Array.isArray(d.content))throw new Error('CJ 列表格式异常');return d.content.flatMap(x=>Array.isArray(x.productList)?x.productList:[])},
 detail:pid=>request('product/query',{pid}),inventory:pid=>request('product/stock/getInventoryByPid',{pid}),
 freight:(startCountryCode,endCountryCode,vid)=>request('logistic/freightCalculate',null,{startCountryCode,endCountryCode,products:[{quantity:1,vid}]})};
}
export async function collectCJ(client,{limit=12,checkedAt=new Date().toISOString()}={}){
 if(!Number.isInteger(limit)||limit<1||limit>30)throw new Error('单次采集上限 30 件');
 await client.authenticate();const candidates=new Map();
 for(const word of ['bra underwear','women panties','men boxer underwear','lingerie set','sexy lingerie']){
  for(const x of await client.search(word))if(x.id&&String(x.saleStatus)==='3'&&classify(x)&&!candidates.has(x.id))candidates.set(x.id,x);
 }
 const groups=categories.map(c=>[...candidates.values()].filter(x=>classify(x)===c));const products=[];const used=new Set();
 for(let i=0;i<limit;i++){
  const group=groups[i%groups.length];let row=group.shift();
  if(!row)row=groups.find(g=>g.length)?.shift();if(!row)break;if(used.has(row.id))continue;used.add(row.id);
  const detail=await client.detail(row.id);const inv=await client.inventory(row.id);
  if(String(detail.pid)!==String(row.id))throw new Error('供应商商品编号不一致');
  const normalized=normalizeCJ(detail,inv,checkedAt);
  if(normalized)products.push(normalized);
 }
 return {mode:'supplier_review',checkedAt,products};
}
