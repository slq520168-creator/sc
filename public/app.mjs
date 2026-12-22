import {normalizeCatalog,filterProducts} from './catalog.mjs';
const allowed=['内衣','内裤','情趣内衣'];const $=id=>document.getElementById(id);let products=[],category='',ready=false,ordersOpen=false;
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function productImage(product){
  if(!product.image)return null;
  const img=el('img');
  img.src=product.image;img.alt=product.name;img.loading='lazy';img.decoding='async';
  img.referrerPolicy='no-referrer';
  img.addEventListener('error',()=>img.remove(),{once:true});
  return img;
}
function productPrice(product){
  if(product.price===null)return '价格以合作平台为准';
  try{return new Intl.NumberFormat('zh-CN',{style:'currency',currency:product.currency}).format(product.price)+' · 参考价'}
  catch{return '价格以合作平台为准'}
}
function productDetails(product){
  const details=el('details');
  details.append(el('summary','商品详情'));
  const fields=el('dl');
  const pairs=[['来源',product.source],['分类',product.category]];
  if(product.brand.trim())pairs.push(['品牌',product.brand.trim()]);
  for(const [label,value] of pairs)fields.append(el('dt',label),el('dd',value));
  details.append(fields);
  return details;
}
function productCard(product){
  const card=el('article');
  card.className='product';
  const img=productImage(product);
  if(img)card.append(img);
  card.append(el('h3',product.name),el('p',product.source));if(!product.variants?.length)card.append(el('p',productPrice(product)));card.append(productDetails(product));
  if(product.variants?.length){
    const select=el('select'),region=el('select'),price=el('p'),stock=el('p');
    select.setAttribute('aria-label','规格');region.setAttribute('aria-label','配送地区');
    for(const v of product.variants){const opt=el('option',v.option);opt.value=v.id;select.append(opt)}
    function choices(){const v=product.variants.find(x=>x.id===select.value);region.replaceChildren(...v.offers.map(o=>{let n=el('option',o.destination);n.value=o.destination;return n}));update()}
    function update(){const o=product.variants.find(x=>x.id===select.value)?.offers.find(o=>o.destination===region.value);const fresh=o&&Date.now()-Date.parse(o.checkedAt)<=6*3600000&&Date.now()-Date.parse(product.checkedAt)<=6*3600000;price.textContent=fresh?new Intl.NumberFormat('zh-CN',{style:'currency',currency:o.currency}).format(o.priceCents/100)+'（含已核实运费）':'价格待确认';stock.textContent=fresh?'供应商库存 '+o.stock+' 件':'库存待确认';if(button)button.disabled=!fresh;}
    let button=null;card.append(select,region,price,stock);
    if(ordersOpen){button=el('button','提交订单申请');card.append(button);button.addEventListener('click',()=>{
      const form=el('form'), email=el('input'),qty=el('input'), consent=el('input'),notice=el('p','仅提交订单申请，不扣款；邮箱用于联系确认，确认前不向供应商发送个人资料。'), label=el('label','我同意使用邮箱联系确认订单。'), submit=el('button','确认提交'),result=el('p');
      email.type='email';email.placeholder='联系邮箱';email.required=true;qty.type='number';qty.min='1';qty.max='10';qty.value='1';qty.required=true;consent.type='checkbox';consent.required=true;label.prepend(consent);submit.type='submit';result.setAttribute('role','status');
      const requestId=crypto.randomUUID();form.append(notice,email,qty,label,submit,result);card.append(form);button.disabled=true;
      form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;try{let r=await fetch('./api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:product.id,variantId:select.value,destination:region.value,quantity:Number(qty.value),email:email.value,consent:consent.checked,requestId})});let j=await r.json();if(!r.ok)throw new Error(j.error||'提交失败');result.textContent='订单申请编号：'+j.id+'，待确认，尚未付款。';email.disabled=qty.disabled=consent.disabled=true;}catch(err){result.textContent=err.message;submit.disabled=false}})
    },{once:true})}
    select.addEventListener('change',choices);region.addEventListener('change',update);choices();return card;
  }
  const link=el('a','前往合作平台');
  link.className='visit';link.href=product.url;link.target='_blank';
  link.rel='sponsored noopener noreferrer';
  card.append(link);
  return card;
}
function render(){
  if(!ready)return;
  const list=filterProducts(products,$('search').value,category);
  $('count').textContent=list.length+' 件';
  $('status').textContent=!products.length?'商品来源尚未接入，暂无可展示商品。':!list.length?'没有符合条件的商品。':'';
  $('products').replaceChildren(...list.map(productCard));
}
function categories(){const values=['',...allowed];$('categories').replaceChildren(...values.map(v=>{const b=el('button',v||'全部');b.setAttribute('aria-pressed',String(category===v));b.addEventListener('click',()=>{category=v;categories();render()});return b}))}
async function load(){ready=false;$('retry').hidden=true;$('count').textContent='';$('products').replaceChildren();$('categories').replaceChildren();$('status').textContent='正在读取商品目录…';const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);try{const response=await fetch('./catalog.json',{cache:'no-cache',signal:controller.signal});if(!response.ok)throw new Error('Catalog unavailable');products=normalizeCatalog(await response.json()).filter(p=>allowed.includes(p.category));category='';if(products.some(p=>p.variants?.length)){try{const cfg=await fetch('./api/orders/status',{cache:'no-store',signal:controller.signal});ordersOpen=cfg.ok&&(await cfg.json()).open===true}catch{ordersOpen=false}}ready=true;categories();render()}catch(e){console.error('Catalog load failed',e);$('status').textContent='商品目录暂不可用，请重试。';$('retry').hidden=false}finally{clearTimeout(timeout)}}
$('search').addEventListener('input',render);$('retry').addEventListener('click',load);load();