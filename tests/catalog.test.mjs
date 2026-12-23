import test from 'node:test';import assert from 'node:assert/strict';import {httpsUrl,normalizeCatalog,filterProducts} from '../public/catalog.mjs';
const p={id:'test',name:'Test',source:'Test source',url:'https://example.com/',category:'Test category'};
test('empty catalog',()=>assert.deepEqual(normalizeCatalog({products:[]}),[]));
test('unsafe links rejected',()=>{for(const url of ['javascript:alert(1)','http://example.com','https://a:b@example.com']){assert.equal(httpsUrl(url),null);assert.throws(()=>normalizeCatalog({products:[{...p,url}]}))}});
test('duplicate ids rejected',()=>assert.throws(()=>normalizeCatalog({products:[p,p]})));
test('search and category',()=>{const list=normalizeCatalog({products:[p]});assert.equal(filterProducts(list,'TEST','Test category').length,1);assert.equal(filterProducts(list,'missing').length,0)});
test('invalid prices not fabricated',()=>assert.equal(normalizeCatalog({products:[{...p,price:-1,currency:'USD'}]})[0].price,null));test('price format is real catalog currency and supplier chart is present only if valid',async()=>{
 const {formatCatalogPrice,normalizeSizeChart}=await import('../public/catalog.mjs');
 assert.equal(formatCatalogPrice({price:4.88,currency:'USD'}),'US$4.88');
 assert.equal(formatCatalogPrice({price:1000,currency:'USD'}),'US$1,000.00');
 assert.equal(formatCatalogPrice({price:29,currency:'CNY'}),'查看价格');
 assert.doesNotMatch(formatCatalogPrice({price:4.88,currency:'USD'}),/参考价/);
 assert.equal(formatCatalogPrice({price:null,currency:'USD'}),'查看价格');
 assert.equal(normalizeSizeChart(undefined),null);
 assert.equal(normalizeSizeChart({unit:'cm',columns:['尺码','胸围'],rows:[['M','84–88']]}).rows[0][1],'84–88');
 assert.equal(normalizeSizeChart({unit:'cm',columns:['尺码','胸围'],rows:[['M','未知']]}),null);
});
test('affiliate sizes are optional, safe, and never fabricate offers',()=>{
 const [row]=normalizeCatalog({products:[{...p,sizes:['S','M','L','XL'],price:15.99,currency:'USD'}]});
 assert.deepEqual(row.sizes,['S','M','L','XL']);
 assert.deepEqual(row.variants,[]);
 assert.deepEqual(normalizeCatalog({products:[{...p,sizes:['S','S','<script>','',false]}]})[0].sizes,['S']);
});
