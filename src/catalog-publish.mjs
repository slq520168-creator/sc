import {categories,https} from './providers/cj.mjs';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,180}$/.test(v);
const str=v=>typeof v==='string'&&v.trim()?v.trim():null;
const cents=v=>Number.isSafeInteger(v)&&v>0&&v<100000000;
const country=v=>typeof v==='string'&&/^[A-Z]{2}$/.test(v);
const currency=v=>['USD','CNY','EUR','GBP'].includes(v);
const age=(v,now)=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=now?now-Date.parse(v):Infinity;
export function approvedCatalog(report,{now=Date.now(),maxAgeMs=6*3600000}={}){
 if(!Array.isArray(report?.products)||!report.products.length)throw new Error('没有真实商品，禁止覆盖目录');
 const seen=new Set(),products=[];
 for(const p of report.products){
  if(p.review?.publish!==true)continue;
  if(!id(p.id)||seen.has(p.id)||!str(p.name)||!str(p.source)||!categories.includes(p.category)||!https(p.image)||age(p.checkedAt,now)>maxAgeMs)throw new Error('商品信息无效或库存核实时间已过期');
  if(p.review.imageRights!=='approved'||p.review.shipping!=='validated'||p.review.retailPrice!=='approved')throw new Error('商品图片、配送或售价未通过审核');
  if(!Array.isArray(p.variants)||!p.variants.length)throw new Error('没有实际 SKU');
  const variants=[],vids=new Set();
  for(const v of p.variants){
   if(!id(v.id)||vids.has(v.id)||!str(v.sku)||!str(v.option)||!Number.isFinite(v.cost)||v.cost<=0||!currency(v.currency)||!Array.isArray(v.warehouses))throw new Error('SKU 数据不完整');
   vids.add(v.id);
   const shipments=[];
   if(!Array.isArray(v.deliveryOffers))throw new Error('未核实配送报价');
   for(const o of v.deliveryOffers){
    if(!country(o.destination)||!country(o.warehouse)||!str(o.service)||o.currency!==v.currency||!cents(o.retailCents)||!(Number.isSafeInteger(o.freightCents)&&o.freightCents>=0)||age(o.checkedAt,now)>maxAgeMs)throw new Error('无有效运费或零售价');
    const warehouse=v.warehouses.find(w=>w.country===o.warehouse&&Number.isInteger(w.stock)&&w.stock>0);
    if(!warehouse)throw new Error('配送仓库无真实可用库存');
    if(o.retailCents<=Math.ceil(v.cost*100)+o.freightCents)throw new Error('零售价没有覆盖实际货款和运费');
    if(shipments.some(s=>s.destination===o.destination))throw new Error('同一地区重复配送报价');
    shipments.push({destination:o.destination,warehouse:o.warehouse,service:o.service,stock:warehouse.stock,priceCents:o.retailCents,currency:o.currency,checkedAt:o.checkedAt});
   }
   if(shipments.length)variants.push({id:v.id,sku:v.sku,option:v.option,image:https(v.image)||p.image,offers:shipments});
  }
  if(!variants.length)throw new Error('无可销售规格');
  seen.add(p.id);products.push({id:p.id,name:p.name,source:p.source,category:p.category,image:p.image,images:(p.images||[]).map(https).filter(Boolean),checkedAt:p.checkedAt,variants});
 }
 if(!products.length)throw new Error('没有已审核商品，禁止发布空目录');
 return {products,generatedAt:new Date(now).toISOString()};
}
export function selectOrderLine(catalog,{productId,variantId,destination,quantity},now=Date.now()){
 if(!id(productId)||!id(variantId)||!country(destination)||!Number.isInteger(quantity)||quantity<1||quantity>10)throw new Error('商品、规格、地区或数量无效');
 const p=catalog.products.find(p=>p.id===productId);
 const v=p?.variants?.find(v=>v.id===variantId);const o=v?.offers?.find(o=>o.destination===destination);
 if(!p||!v||!o||age(p.checkedAt,now)>6*3600000||age(o.checkedAt,now)>6*3600000||o.stock<quantity||!cents(o.priceCents))throw new Error('商品库存或配送报价需要重新确认');
 return {productId,variantId,source:p.source,sku:v.sku,name:p.name,option:v.option,quantity,destination,warehouse:o.warehouse,service:o.service,unitCents:o.priceCents,totalCents:o.priceCents*quantity,currency:o.currency};
}
