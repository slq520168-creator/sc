import {normalizeCatalog,filterProducts,formatCatalogPrice,selectFeaturedProducts,filterPrice} from './catalog.mjs';
const allowed=['内衣','内裤','情趣内衣'];const $=id=>document.getElementById(id);let products=[],category='',featuredMode=true,priceMin=null,priceMax=null,ready=false,ordersOpen=false,page=1,totalPages=1;const PAGE_SIZE=24;
let visibleList=[],renderEpoch=0,restoring=false,pendingCheckout="";
// Keep the shop tab and restore its exact browse position if Safari/PWA reloads during checkout.
const BROWSE_KEY='sc:browse-return:v1', BROWSE_TTL=2*3600000;
function rememberBrowse(forCheckout=false,productId=''){
  if(forCheckout&&productId){pendingCheckout=productId;$('checkout-return').hidden=false;const dialog=$('size-guide');if(dialog.open)dialog.close()}
  if(!ready)return;
  const snapshot=JSON.stringify({category,featured:featuredMode,priceMin,priceMax,query:$('search').value.slice(0,120),page,scrollY:Math.max(0,window.scrollY),checkoutId:pendingCheckout,at:Date.now()});
  try{sessionStorage.setItem(BROWSE_KEY,snapshot)}catch{}
  if(forCheckout)try{localStorage.setItem(BROWSE_KEY,snapshot)}catch{}
}
function getBrowseState(){
  const candidates=[];
  for(const key of ['sessionStorage','localStorage'])try{
    const item=JSON.parse(window[key].getItem(BROWSE_KEY)||'null');
    if(item&&Number.isFinite(item.at)&&Date.now()-item.at>=0&&Date.now()-item.at<=BROWSE_TTL&&
       (item.category===''||allowed.includes(item.category))&&typeof item.query==='string'&&
       Number.isSafeInteger(item.page)&&item.page>=1&&Number.isFinite(item.scrollY)&&item.scrollY>=0)candidates.push(item);
  }catch{}
  return candidates.sort((a,b)=>b.at-a.at)[0]||null;
}
function restoreBrowseState(state){
  if(!state)return;
  category=state.category;featuredMode=state.featured===true||(state.featured===undefined&&!state.category&&!state.query&&!state.checkoutId);priceMin=validBound(state.priceMin);priceMax=validBound(state.priceMax);if(priceMin!==null&&priceMax!==null&&priceMin>priceMax){priceMin=null;priceMax=null}syncPriceButton();$('search').value=state.query.slice(0,120);pendingCheckout=typeof state.checkoutId==='string'?state.checkoutId:'';$('checkout-return').hidden=!pendingCheckout;
  for(const b of $('categories').querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(!featuredMode&&b.dataset.filter===category));
}
function restoreBrowseScroll(state){
  if(!state)return;
  try{localStorage.removeItem(BROWSE_KEY)}catch{}
  requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:state.scrollY,behavior:'instant'})));
}
window.addEventListener('pagehide',()=>rememberBrowse());
$('continue-shopping').addEventListener('click',()=>{
 const target=Array.from($('products').querySelectorAll('[data-product-id]')).find(card=>card.dataset.productId===pendingCheckout);
 $('checkout-return').hidden=true;pendingCheckout='';
 if(target)target.scrollIntoView({block:'center',behavior:'instant'});
 rememberBrowse();try{localStorage.removeItem(BROWSE_KEY)}catch{}
});

function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function productImage(product){
  if(!product.image)return null;
  const img=el('img');
  img.src=product.image;img.alt=product.name;img.loading='lazy';img.decoding='async';
  img.referrerPolicy='no-referrer';
  img.addEventListener('error',()=>img.remove(),{once:true});
  return img;
}
function productPrice(product){return formatCatalogPrice(product)}
$('open-size-guide').addEventListener('click',()=>$('size-guide').showModal());
$('close-size-guide').addEventListener('click',()=>$('size-guide').close());
function productCard(product){
  const card=el('article');
  card.className='product';card.dataset.productId=product.id;
  const img=productImage(product);
  const photo=el('div');photo.className='product-photo';if(img)photo.append(img);card.append(photo);
  const brand=el('p',product.sizes?.length?'尺码 '+product.sizes.join(' / '):product.brand.trim()||product.category);brand.className='product-brand';card.append(el('h3',product.name),brand);
  if(!product.variants?.length){const p=el('p',productPrice(product));p.className='product-price';card.append(p)}
  if(product.variants?.length){
    const select=el('select'),region=el('select'),price=el('p'),stock=el('p');
    select.setAttribute('aria-label','规格');region.setAttribute('aria-label','配送地区');price.className='product-price';
    for(const v of product.variants){const opt=el('option',v.option);opt.value=v.id;select.append(opt)}
    function choices(){const v=product.variants.find(x=>x.id===select.value);region.replaceChildren(...v.offers.map(o=>{let n=el('option',o.destination);n.value=o.destination;return n}));update()}
    function update(){const o=product.variants.find(x=>x.id===select.value)?.offers.find(o=>o.destination===region.value);const fresh=o&&Date.now()-Date.parse(o.checkedAt)<=6*3600000&&Date.now()-Date.parse(product.checkedAt)<=6*3600000;price.textContent=fresh&&o.currency==='USD'?formatCatalogPrice({price:o.priceCents/100,currency:o.currency})+'（含已核实运费）':'价格待确认';stock.textContent=fresh?'供应商库存 '+o.stock+' 件':'库存待确认';if(button)button.disabled=!fresh;}
    let button=null;card.append(select,region,price,stock);
    if(ordersOpen){button=el('button','提交订单申请');card.append(button);button.addEventListener('click',()=>{
      const form=el('form'), email=el('input'),qty=el('input'), consent=el('input'),notice=el('p','仅提交订单申请，不扣款；邮箱用于联系确认，确认前不向供应商发送个人资料。'), label=el('label','我同意使用邮箱联系确认订单。'), submit=el('button','确认提交'),result=el('p');
      email.type='email';email.placeholder='联系邮箱';email.setAttribute('aria-label','联系邮箱');email.required=true;qty.type='number';qty.setAttribute('aria-label','数量');qty.min='1';qty.max='10';qty.value='1';qty.required=true;consent.type='checkbox';consent.required=true;label.prepend(consent);submit.type='submit';result.setAttribute('role','status');
      const requestId=crypto.randomUUID();form.append(notice,email,qty,label,submit,result);card.append(form);button.disabled=true;
      form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;try{let r=await fetch('./api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:product.id,variantId:select.value,destination:region.value,quantity:Number(qty.value),email:email.value,consent:consent.checked,requestId})});let j=await r.json();if(!r.ok)throw new Error(j.error||'提交失败');result.textContent='订单申请编号：'+j.id+'，待确认，尚未付款。';email.disabled=qty.disabled=consent.disabled=true;}catch(err){result.textContent=err.message;submit.disabled=false}})
    },{once:true})}
    select.addEventListener('change',choices);region.addEventListener('change',update);choices();return card;
  }
  const link=el('a','下单');
  link.className='visit';link.href=product.url;link.target='_blank';
  link.rel='sponsored noopener noreferrer';
  link.title='商家结算，另开下单窗口，商城保留浏览位置';
  link.setAttribute('aria-label','下单（广告链接）');const ad=el('small','广告');ad.className='paid-link-tag';link.append(ad);
  link.addEventListener('click',()=>rememberBrowse(true,product.id));
  const actions=el('div');actions.className='product-actions';actions.append(link);card.append(actions);
  return card;
}
function setCounts(){
  const counts=Object.fromEntries(allowed.map(name=>[name,0]));
  for(const p of products)counts[p.category]++;
  for(const b of $('categories').querySelectorAll('[data-filter]')){
    const count=b.dataset.filter?counts[b.dataset.filter]:products.length;
    b.querySelector('.category-count').textContent=count;
    b.setAttribute('aria-label',(b.dataset.filter||'全部')+' '+count+'款');
  }
}
function updatePagination(){
  $('pagination').hidden=!visibleList.length||page>=totalPages;
  $('next-page').hidden=page>=totalPages;
}
function appendNext(){
  if(!ready||page>=totalPages)return false;
  const begin=page*PAGE_SIZE;page++;
  $('products').append(...visibleList.slice(begin,page*PAGE_SIZE).map(productCard));
  updatePagination();return true;
}
function render(){
  if(!ready)return;
  renderEpoch++;restoring=false;page=1;
  const query=$('search').value.trim();
  const filtered=!!query||priceMin!==null||priceMax!==null;
  const onHome=featuredMode&&!category&&!filtered;
  visibleList=onHome?selectFeaturedProducts(products):filterPrice(filterProducts(products,query,category),priceMin,priceMax);
  $('shop-title').textContent=onHome?'首页精选':filtered?'搜索结果':category||'全部商品';
  $('count').textContent=products.length?'共 '+visibleList.length+' 款':'';
  $('status').textContent=!products.length?'暂无可购买商品，敬请期待。':!visibleList.length?'没有找到相关商品，试试其他分类或关键词。':'';
  $('catalog-state').hidden=visibleList.length>0;
  totalPages=onHome?1:Math.max(1,Math.ceil(visibleList.length/PAGE_SIZE));
  $('products').replaceChildren(...visibleList.slice(0,onHome?30:PAGE_SIZE).map(productCard));
  updatePagination();
}
async function restoreLoaded(state){
  if(!state)return;
  const epoch=renderEpoch,target=Math.min(state.page,totalPages);
  restoring=true;
  while(page<target){
    await new Promise(requestAnimationFrame);
    if(epoch!==renderEpoch)return;
    appendNext();
  }
  if(epoch===renderEpoch){restoring=false;restoreBrowseScroll(state);}
}
if(typeof IntersectionObserver==='function'){
  const observer=new IntersectionObserver(entries=>{
    if(!restoring&&entries.some(e=>e.isIntersecting&&e.intersectionRatio>0))appendNext();
  },{rootMargin:'300px 0px',threshold:0});
  observer.observe($('pagination'));
}
function setCategory(value){
  if(value!==''&&!allowed.includes(value))return;
  featuredMode=false;category=value;page=1;
  for(const b of $('categories').querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===category));
  render();
  $('shop').scrollIntoView({block:'start'});
}
function validBound(v){return typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null}
function syncPriceButton(){$('open-price-filter').setAttribute('aria-pressed',String(priceMin!==null||priceMax!==null))}
function applyPrice(min,max){priceMin=min;priceMax=max;syncPriceButton();render();$('shop').scrollIntoView({block:'start'});rememberBrowse()}
$('open-price-filter').addEventListener('click',()=>{$('price-min').value=priceMin??'';$('price-max').value=priceMax??'';$('price-max').setCustomValidity('');$('price-filter').showModal()});
$('close-price-filter').addEventListener('click',()=>$('price-filter').close());
for(const id of ['price-min','price-max'])$(id).addEventListener('input',()=>$('price-max').setCustomValidity(''));
$('price-form').addEventListener('submit',e=>{e.preventDefault();const min=validBound($('price-min').valueAsNumber),max=validBound($('price-max').valueAsNumber);if(min!==null&&max!==null&&min>max){$('price-max').setCustomValidity('最高价不能低于最低价');$('price-max').reportValidity();return}$('price-filter').close();applyPrice(min,max)});
$('clear-price').addEventListener('click',()=>{$('price-min').value='';$('price-max').value='';$('price-max').setCustomValidity('');$('price-filter').close();applyPrice(null,null)});
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();featuredMode=true;category='';priceMin=priceMax=null;$('search').value='';syncPriceButton();for(const b of $('categories').querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed','false');render();window.scrollTo({top:0,behavior:'instant'});rememberBrowse()});
async function load(){
  const returnState=getBrowseState();
  ready=false;ordersOpen=false;page=1;$('pagination').hidden=true;$('retry').hidden=true;$('count').textContent='';
  $('products').replaceChildren();$('catalog-state').hidden=false;
  $('status').textContent='正在加载商品…';
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch('./catalog.json',{cache:'no-cache',signal:controller.signal});
    if(!response.ok)throw new Error('Catalog unavailable');
    products=normalizeCatalog(await response.json()).filter(p=>allowed.includes(p.category));
    if(products.some(p=>p.variants?.length)){
      try{const cfg=await fetch('./api/orders/status',{cache:'no-store',signal:controller.signal});ordersOpen=cfg.ok&&(await cfg.json()).open===true}catch{ordersOpen=false}
    }
    restoreBrowseState(returnState);ready=true;setCounts();render();await restoreLoaded(returnState);
  }catch(e){
    console.error('Catalog load failed',e);
    $('status').textContent='商品暂时无法加载，请重试。';$('retry').hidden=false;
  }finally{clearTimeout(timeout)}
}
for(const b of $('categories').querySelectorAll('[data-filter]'))b.addEventListener('click',()=>setCategory(b.dataset.filter));
for(const b of document.querySelectorAll('[data-category]'))b.addEventListener('click',()=>setCategory(b.dataset.category));
$('search').addEventListener('input',()=>{page=1;render()});
$('next-page').addEventListener('click',()=>appendNext());
$('search').addEventListener('keydown',e=>{if(e.key==='Enter')$('shop').scrollIntoView({block:'start'})});
$('retry').addEventListener('click',load);load();
