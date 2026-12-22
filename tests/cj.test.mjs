import test from 'node:test';import assert from 'node:assert/strict';import {classify,normalizeCJ,collectCJ} from '../src/providers/cj.mjs';
test('only three apparel groups',()=>{
 assert.equal(classify({nameEn:'Cotton bra'}),'内衣');assert.equal(classify({nameEn:'Men boxer underwear'}),'内裤');assert.equal(classify({nameEn:'Sexy lingerie set'}),'情趣内衣');
 for(const nameEn of ['Lingerie toy','Baby underwear','Lingerie bikini','Phone case','BDSM underwear'])assert.equal(classify({nameEn}),null);
});
const detail={pid:'1',status:'3',productName:'["棉质文胸"]',productNameEn:'Cotton bra',bigImage:'https://example.com/1.jpg',variants:[{vid:'1a',variantSku:'SKU1',variantKey:'M',variantSellPrice:'2.50'},{vid:'1b',variantSku:'SKU2',variantKey:'L',variantSellPrice:'2.50'}]};
const inventory={variantInventories:[{vid:'1a',inventory:[{countryCode:'CN',verifiedWarehouse:1,totalInventory:8}]},{vid:'1b',inventory:[{countryCode:'CN',verifiedWarehouse:2,totalInventory:80}]}]};
test('supplier SKU, price and warehouse only from verified inventory',()=>{
 const p=normalizeCJ(detail,inventory,'2026-12-22');assert.equal(p.name,'棉质文胸');assert.equal(p.variants.length,1);assert.equal(p.variants[0].cost,2.5);assert.equal(p.variants[0].warehouses[0].stock,8);assert.equal(p.review.publish,false);assert.equal(normalizeCJ(detail,{variantInventories:[]},'now'),null);
});
test('only real successful provider rows, deduplicated',async()=>{
 const client={authenticate:async()=>{},search:async()=>[{id:'1',nameEn:'Cotton bra',saleStatus:'3'},{id:'2',nameEn:'Phone case',saleStatus:'3'}],detail:async()=>detail,inventory:async()=>inventory};
 const report=await collectCJ(client);assert.equal(report.products.length,1);assert.equal(report.products[0].review.publish,false);
});
