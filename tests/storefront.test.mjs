import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
test('storefront has genuine browse controls and no supplier-configuration copy',()=>{
 const html=read('index.html'),js=read('app.mjs');
 assert.match(html,/<header[^>]*class="site-header"/);
 for(const name of ['内衣','内裤','情趣内衣']) assert.ok(html.includes('data-category="'+name+'"'));
 assert.match(html,/id="search"/);
 assert.match(html,/id="shop"/);
 assert.match(html,/id="products"/);
 assert.match(js,/querySelectorAll\('\[data-category\]'\)/);
 assert.doesNotMatch(js,/商品来源尚未接入|正在读取商品目录/);
 assert.match(js,/暂无可购买商品/);
});
test('store layout has a mobile two-column grid without third-party resource dependencies',()=>{
 const css=read('style.css'),html=read('index.html');
 assert.match(css,/grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
 assert.match(css,/@media \(min-width: 900px\)/);
 assert.doesNotMatch(css,/@import|url\(https?:/);
 assert.doesNotMatch(html,/<(?:script|link)[^>]+(?:src|href)="https?:/);
});
test('live offer and order gate remain in place',()=>{
 const js=read('app.mjs');
 assert.match(js,/\.\/api\/orders\/status/);
 assert.match(js,/if\(ordersOpen\)/);
 assert.match(js,/requestId/);
 assert.match(js,/6\*3600000/);
 assert.match(js,/if\(!fresh\)|button\.disabled=!fresh/);
});
import {createWorker} from '../src/worker-runtime.mjs';
test('home displays eight local photographic assets rather than decorative silhouettes', async()=>{
 const html=read('index.html'),photos=JSON.parse(read('editorial.json'));
 assert.match(html,/<img class="hero-art" src="\.\/editorial\/hero\.webp"/);
 for(const name of ['bra','briefs','lingerie'])assert.match(html,new RegExp('<img[^>]+src="\\./editorial/'+name+'\\.webp"'));
 assert.equal(Object.keys(photos).length,8);
 assert.match(html,/class="style-grid"/);
 for(const name of ['cotton','soft','daily','lace']) assert.match(html,new RegExp('src="\\./editorial/'+name+'\\.webp"'));
 const worker=createWorker({'/catalog.json':'{"products":[]}',...photos},'abcdef1');
 for(const path of Object.keys(photos)){
   const res=await worker.fetch(new Request('https://store.example'+path));
   assert.equal(res.status,200);
   assert.equal(res.headers.get('content-type'),'image/webp');
   const data=Buffer.from(await res.arrayBuffer());
   assert.equal(data.toString('ascii',0,4),'RIFF');
   assert.equal(data.toString('ascii',8,12),'WEBP');
   assert.ok(data.length<100000);
 }
});
test('compact shop cards and concise promotion disclosure',()=>{
 const html=read('index.html'),js=read('app.mjs'),css=read('style.css');
 assert.doesNotMatch(js,/· 参考价|推广链接 · 可能获佣/);
 assert.doesNotMatch(html,/商家结算，价格以结算页为准。本站可能获得佣金。/);
 assert.doesNotMatch(html,/广告商品|id="shop-disclosure"|id="page-info"|<footer\b/);
 assert.doesNotMatch(html,/推广合作|成交获佣|THE SHOP|STYLE EDIT|SIZE GUIDE<\/p>/);
 assert.match(js,/setAttribute\('aria-label','立即下单'\)/);
 assert.doesNotMatch(js,/有偿链接|付费链接/);
 assert.match(css,/\.share-dialog \.price-buttons\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.doesNotMatch(js,/广告/);
 assert.match(html,/class="brand-mark" src="\.\/icon-192\.png"/);
 assert.match(html,/<h2 id="shop-title">优选推荐<\/h2>/);
 assert.match(js,/!onHome&&products.length/);
 assert.match(css,/\.product-actions\{[^}]*align-items:center/);
 assert.match(css,/\.product-actions \.visit\{[^}]*width:auto[^}]*background:#c92f37/);
 assert.doesNotMatch(js,/已展示/);
 assert.match(css,/\.product h3\{[^}]*-webkit-line-clamp:2/);
 assert.match(css,/\.product-actions\{[^}]*margin-top:auto/);
});
test('one illustrated guide opens from persistent header, not from individual cards',async()=>{
 const html=read('index.html'),js=read('app.mjs'),css=read('style.css');
 assert.match(html,/<header[\s\S]*?id="open-size-guide"[\s\S]*?<\/header>/);
 assert.equal((html.match(/id="open-size-guide"/g)||[]).length,1);
 assert.match(html,/<dialog[^>]+id="size-guide"/);
 assert.match(html,/<img[^>]+src="\.\/size-guide\.webp"/);
 assert.doesNotMatch(js,/productDetails\(product\)|product-size/);
 assert.match(js,/showModal\(/);
 assert.match(css,/\.site-header\{[^}]*position:sticky[^}]*top:0/);
 const guide=JSON.parse(read('size-guide.json'));
 const worker=createWorker({'/catalog.json':'{"products":[]}','/size-guide.webp':guide},'abcdef1');
 const response=await worker.fetch(new Request('https://store.example/size-guide.webp'));
 assert.equal(response.status,200);
 assert.equal(response.headers.get('content-type'),'image/webp');
 assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii',8,12),'WEBP');
});
test('checkout keeps browser Back available, preserves standalone sheet and restores browse state',()=>{
 const html=read('index.html'),js=read('app.mjs');
 assert.match(html,/id="checkout-return"/);
 assert.match(html,/id="continue-shopping"/);
 assert.match(js,/link\.target=isStandaloneShop\(\)\?'_blank':'_self'/);
 assert.match(js,/window\.addEventListener\('pageshow',[\s\S]*?restoreBrowseScroll\(state\)/);
 assert.doesNotMatch(html,/关闭下单窗口即可继续购物/);
 assert.match(js,/rememberBrowse\(true,product\.id\)/);
 assert.match(js,/checkoutId:pendingCheckout/);
 assert.match(js,/continue-shopping/);
 assert.match(js,/dataset\.productId=product\.id/);
});

import {normalizeCatalog,selectFeaturedProducts,filterPrice} from '../public/catalog.mjs';
test('homepage has exactly 30 unique existing USD products and all categories remain available',()=>{
 const catalog=normalizeCatalog(JSON.parse(read('catalog.json'))),featured=selectFeaturedProducts(catalog);
 assert.equal(featured.length,30);assert.equal(new Set(featured.map(x=>x.id)).size,30);
 for(const category of ['内衣','内裤','情趣内衣'])assert.equal(featured.filter(x=>x.category===category).length,10);
 assert.ok(featured.every(x=>x.url&&x.image&&x.currency==='USD'&&x.price>0&&x.price<=15));
 assert.equal(catalog.length,964);
 const js=read('app.mjs');assert.match(js,/featuredMode=false;category=value/);assert.match(js,/selectFeaturedProducts\(products\)/);
});
test('price search uses existing USD prices without additional requests',()=>{
 const products=[{price:2,currency:'USD'},{price:5,currency:'USD'},{price:10,currency:'USD'},{price:3,currency:'EUR'},{price:null,currency:'USD'}];
 assert.deepEqual(filterPrice(products,2,5),products.slice(0,2));assert.deepEqual(filterPrice(products,null,2),[products[0]]);assert.deepEqual(filterPrice(products,10,null),[products[2]]);
 assert.equal(filterPrice(products,null,null).length,5);assert.match(read('index.html'),/id="open-price-filter"/);assert.match(read('app.mjs'),/filterPrice\(filterProducts/);
});
test('PWA manifest, iPhone touch icon and PNG assets return correct types and dimensions',async()=>{
 const html=read('index.html'),manifest=JSON.parse(read('manifest.webmanifest')),icons=JSON.parse(read('pwa-icons.json'));
 assert.match(html,/rel="manifest"/);assert.match(html,/rel="apple-touch-icon" href="\.\/icon-180\.png"/);assert.equal(manifest.name,'全球优选');assert.equal(manifest.display,'standalone');
 const w=createWorker({'/catalog.json':'{"products":[]}','/manifest.webmanifest':JSON.stringify(manifest),...icons},'abcdef1');
 let r=await w.fetch(new Request('https://store.example/manifest.webmanifest'));assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^application\/manifest\+json/);
 for(const size of [180,192,512]){r=await w.fetch(new Request('https://store.example/icon-'+size+'.png'));assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');const png=Buffer.from(await r.arrayBuffer());assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size)}
});

test('product share links contain real product image metadata and no fabricated review',async()=>{
 const catalog=JSON.parse(read('catalog.json'));const item=catalog.products[0];const w=createWorker({'/catalog.json':JSON.stringify(catalog),'/index.html':read('index.html')},'abcdef1');
 const r=await w.fetch(new Request('https://store.example/?product='+encodeURIComponent(item.id)));assert.equal(r.status,200);
 const html=await r.text();assert.match(html,/property="og:image"/);assert.ok(html.includes(item.image.replaceAll('&','&amp;')));assert.match(html,/name="twitter:card" content="summary_large_image"/);assert.ok(html.includes(item.name));assert.match(read('app.mjs'),/navigator.share\(\{\.\.\.data,files:\[shareFile\]\}\)/);
});
test('share image endpoint accepts only real catalog photos and validates upstream image type',async()=>{
 const catalog={products:[{id:'ok',name:'test',image:'https://cdn.shopify.com/photo.jpg'},{id:'bad',image:'https://example.net/photo.jpg'}]};
 const w=createWorker({'/catalog.json':JSON.stringify(catalog)},'abcdef1');const saved=globalThis.fetch;let calls=0;
 globalThis.fetch=async(url,opts)=>{calls++;assert.equal(url,'https://cdn.shopify.com/photo.jpg');assert.equal(opts.redirect,'manual');return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'image/jpeg'}})};
 try{let r=await w.fetch(new Request('https://store.example/api/share-image?product=bad'));assert.equal(r.status,404);assert.equal(calls,0);r=await w.fetch(new Request('https://store.example/api/share-image?product=ok'));assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/jpeg');assert.equal((await r.arrayBuffer()).byteLength,3);assert.equal(calls,1)}finally{globalThis.fetch=saved}
});

test('mobile search is fixed-size, uses iOS-safe input text and avoids gesture zoom',()=>{
 const html=read('index.html'),css=read('style.css');
 assert.match(html,/<meta name="viewport" content="[^"]*maximum-scale=1[^"]*user-scalable=no/);
 assert.match(css,/html\{[^}]*touch-action:pan-x pan-y[^}]*-webkit-text-size-adjust:100%/);
 assert.match(css,/\.search-box input\{[^}]*font-size:16px[^}]*line-height:18px/);
 assert.doesNotMatch(css,/\.search-box input\{[^}]*font-size:1[0-5]px/);
 assert.match(css,/\.search-box\{[^}]*height:32px[^}]*min-height:32px/);
});

test('merchant relationship notice appears exactly once at the page end',()=>{
 const html=read('index.html'),js=read('app.mjs');
 assert.equal((html.match(/合作商家向本站支付合作费/g)||[]).length,1);
 assert.match(html,/<\/section>\s*<small id="shop-relationship" class="shop-relationship">合作商家向本站支付合作费<\/small>\s*<\/main>/);
 assert.match(js,/aria-describedby','shop-relationship'/);
});

test('product photo opens one full-screen modal, independent from share or checkout',()=>{
 const html=read('index.html'),js=read('app.mjs'),css=read('style.css');
 assert.equal((html.match(/id="product-image-viewer"/g)||[]).length,1);
 assert.match(html,/<button[^>]+id="close-product-image"[^>]+aria-label="关闭图片"/);
 assert.match(js,/photo\.append\(productImageButton\(product,img\),shareIcon\(product\)\)/);
 assert.match(js,/viewer\.showModal\(\)/);
 assert.match(js,/viewer\.addEventListener\('close'[\s\S]*?window\.scrollTo\(/);
 assert.match(css,/\.product-image-viewer\[open\]\{[^}]*display:grid/);
 assert.match(css,/\.product-image-viewer\{[^}]*width:100%[^}]*height:100dvh/);
 assert.match(css,/\.product-image-viewer img\{[^}]*object-fit:contain/);
});
