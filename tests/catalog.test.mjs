import test from 'node:test';import assert from 'node:assert/strict';import {httpsUrl,normalizeCatalog,filterProducts} from '../public/catalog.mjs';
const p={id:'test',name:'Test',source:'Test source',url:'https://example.com/',category:'Test category'};
test('empty catalog',()=>assert.deepEqual(normalizeCatalog({products:[]}),[]));
test('unsafe links rejected',()=>{for(const url of ['javascript:alert(1)','http://example.com','https://a:b@example.com']){assert.equal(httpsUrl(url),null);assert.throws(()=>normalizeCatalog({products:[{...p,url}]}))}});
test('duplicate ids rejected',()=>assert.throws(()=>normalizeCatalog({products:[p,p]})));
test('search and category',()=>{const list=normalizeCatalog({products:[p]});assert.equal(filterProducts(list,'TEST','Test category').length,1);assert.equal(filterProducts(list,'missing').length,0)});
test('invalid prices not fabricated',()=>assert.equal(normalizeCatalog({products:[{...p,price:-1,currency:'USD'}]})[0].price,null));