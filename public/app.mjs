import {normalizeCatalog,filterProducts} from './catalog.mjs';
const allowed=['内衣','内裤','情趣内衣'];const $=id=>document.getElementById(id);let products=[],category='',ready=false;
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
  card.append(el('h3',product.name),el('p',product.source),el('p',productPrice(product)),productDetails(product));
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
async function load(){ready=false;$('retry').hidden=true;$('count').textContent='';$('products').replaceChildren();$('categories').replaceChildren();$('status').textContent='正在读取商品目录…';const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);try{const response=await fetch('./catalog.json',{cache:'no-cache',signal:controller.signal});if(!response.ok)throw new Error('Catalog unavailable');products=normalizeCatalog(await response.json()).filter(p=>allowed.includes(p.category));category='';ready=true;categories();render()}catch(e){console.error('Catalog load failed',e);$('status').textContent='商品目录暂不可用，请重试。';$('retry').hidden=false}finally{clearTimeout(timeout)}}
$('search').addEventListener('input',render);$('retry').addEventListener('click',load);load();