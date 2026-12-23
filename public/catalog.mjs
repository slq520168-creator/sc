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

// Curated from supplier feed and live product catalog. Reviews unavailable; no fabricated rating.
export const FEATURED_IDS=Object.freeze(["AE-1005008971483151","AE-1005009647415339","CM-8080446488633","AE-32823760730","AE-1005012965400218","AE-1005012205308816","AE-1005012346638770","AE-1005012934954188","AE-1005002030620130","AE-1005012348184935","AE-1005010406354682","CM-8168279736377","CM-8042170777657","AE-1005009419681577","CM-8082989744185","AE-1005003253103477","AE-1005008121347834","CM-8072881471545","AE-1005012812804675","AE-1005004620515530","AE-1005001618002637","AE-1005012059357047","AE-1005007198320471","CM-8028808937529","AE-1005012536501731","AE-1005013515003593","CM-8159939002425","AE-1005013781231197","AE-1005002029029609","AE-1005012110735120"]);
export function selectFeaturedProducts(products){const byId=new Map(products.map(p=>[p.id,p]));return FEATURED_IDS.map(id=>byId.get(id)).filter(Boolean)}
export function filterPrice(products,min=null,max=null){if(min===null&&max===null)return products;return products.filter(p=>p.currency==="USD"&&Number.isFinite(p.price)&&p.price>0&&(min===null||p.price>=min)&&(max===null||p.price<=max))}
