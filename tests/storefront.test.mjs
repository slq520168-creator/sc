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
 assert.match(html,/id="shop-disclosure"/);
 assert.match(html,/id="shop-disclosure">广告商品<\/span>/);
 assert.doesNotMatch(html,/推广合作|成交获佣|THE SHOP|STYLE EDIT|SIZE GUIDE<\/p>/);
 assert.match(js,/setAttribute\('aria-describedby','shop-disclosure'\)/);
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
test('checkout opens a separate window, stores product and browse state, and offers return to the exact item',()=>{
 const html=read('index.html'),js=read('app.mjs');
 assert.match(html,/id="checkout-return"/);
 assert.match(html,/id="continue-shopping"/);
 assert.match(js,/link\.target='_blank'/);
 assert.match(js,/rememberBrowse\(true,product\.id\)/);
 assert.match(js,/checkoutId:pendingCheckout/);
 assert.match(js,/continue-shopping/);
 assert.match(js,/dataset\.productId=product\.id/);
});
