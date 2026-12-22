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