export function httpsUrl(value){if(typeof value!=='string')return null;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
const validPrice=(v,c)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&typeof c==='string'&&/^[A-Z]{3}$/.test(c);
export function formatCatalogPrice(product){
 // Supplier imports must provide an actually verified USD price; never relabel another currency.
 if(!validPrice(product?.price,product?.currency)||product.price<=0||product.currency!=='USD')return '查看价格';
 return 'US$'+new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(product.price);
}
export function normalizeSizeChart(value){
 if(!value||!['cm','in'].includes(value.unit)||!Array.isArray(value.columns)||value.columns.length<2||value.columns.length>7||!value.columns.every(v=>typeof v==='string'&&v.trim()&&v.length<=30)||!Array.isArray(value.rows)||!value.rows.length||value.rows.length>30)return null;
 const rows=value.rows.map(row=>Array.isArray(row)&&row.length===value.columns.length&&typeof row[0]==='string'&&row[0].trim()&&row[0].length<=30&&row.slice(1).every(v=>typeof v==='number'&&Number.isFinite(v)&&v>0||typeof v==='string'&&/^\d+(?:\.\d+)?(?:\s*[-–—~至]\s*\d+(?:\.\d+)?)?$/.test(v.trim()))?row.map(String):null);
 if(rows.some(v=>!v))return null;
 return {unit:value.unit,columns:value.columns.map(v=>v.trim()),rows};
}
export function normalizeCatalog(data){if(!data||!Array.isArray(data.products))throw new Error('Invalid catalog');const seen=new Set();return data.products.map(p=>{
 if(!p||typeof p.id!=='string'||!p.id.trim()||seen.has(p.id)||typeof p.name!=='string'||!p.name.trim()||typeof p.source!=='string'||!p.source.trim())throw new Error('Invalid product');
 const variants=Array.isArray(p.variants)?p.variants.map(v=>{
  if(!v||typeof v.id!=='string'||typeof v.option!=='string'||!Array.isArray(v.offers))throw new Error('Invalid variant');
  const offers=v.offers.filter(o=>o&&typeof o.destination==='string'&&/^[A-Z]{2}$/.test(o.destination)&&Number.isSafeInteger(o.priceCents)&&o.priceCents>0&&Number.isInteger(o.stock)&&o.stock>0&&validPrice(o.priceCents/100,o.currency)&&Number.isFinite(Date.parse(o.checkedAt)));
  return {id:v.id,option:v.option,image:httpsUrl(v.image),offers};}):[];
 if(!httpsUrl(p.url)&&!variants.some(v=>v.offers.length))throw new Error('Invalid product');
 seen.add(p.id);
 const sizes=Array.isArray(p.sizes)?[...new Set(p.sizes.filter(v=>typeof v==='string'&&/^[A-Z0-9][A-Z0-9 /-]{0,14}$/i.test(v.trim())).map(v=>v.trim()))].slice(0,16):[];
 return {sizes,id:p.id,name:p.name,source:p.source,category:typeof p.category==='string'&&p.category.trim()?p.category.trim():'其他',brand:typeof p.brand==='string'?p.brand:'',sourceTitle:typeof p.sourceTitle==='string'?p.sourceTitle:'',url:httpsUrl(p.url),image:httpsUrl(p.image),images:Array.isArray(p.images)?p.images.map(httpsUrl).filter(Boolean):[],checkedAt:p.checkedAt,sizeChart:normalizeSizeChart(p.sizeChart),variants,price:validPrice(p.price,p.currency)?p.price:null,currency:p.currency}
})}
export function filterProducts(products,query='',category=''){const q=query.trim().toLowerCase();return products.filter(p=>(!category||p.category===category)&&[p.name,p.brand,p.source,p.category,p.sourceTitle].join(' ').toLowerCase().includes(q))}
