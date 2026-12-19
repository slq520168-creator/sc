import { readFile } from 'node:fs/promises';
import { normalizeCatalog } from '../public/catalog.mjs';

// Import only supplier data with approved publication and promotion rights.
// Usage: node tools/check-catalog.mjs approved-export.json > catalog.review.json
// Optional existing catalog: pass public/catalog.json as the second argument to retain published entries.
// Review the output before replacing public/catalog.json; nothing is published automatically.
const path = process.argv[2];
const basePath = process.argv[3];
function catalogSummary(products) {
  const counts = new Map();
  for (const p of products) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return JSON.stringify(Object.fromEntries(counts));
}
function cleanRows(rows) {
  return rows.map(({currency, ...item}) =>
    item.price === null ? {...item, currency: undefined} : {...item, currency}
  );
}
function reviewKey(product) {
  const {id, name, source, category, brand, url, image, price, currency} = product;
  return JSON.stringify([id, name, source, category, brand, url, image, price, currency ?? null]);
}
try {
  if (!path || process.argv.length > 4) throw new Error('用法：node tools/check-catalog.mjs 已获准供货目录.json [现有目录.json]');
  const data = JSON.parse(await readFile(path, 'utf8'));
  if (!Array.isArray(data?.products)) throw new Error('缺少 products 数组');
  if (data.products.length === 0) throw new Error('供应商目录没有商品，不能替换现有目录');
  const required = ['id', 'name', 'source'];
  const candidates = data.products.map((entry, index) => {
    const item = {...entry};
    for (const key of required) {
      if (typeof item[key] !== 'string' || !item[key].trim()) {
        throw new Error('第 ' + (index + 1) + ' 条缺少 ' + key);
      }
      item[key] = item[key].trim();
    }
    return item;
  });
  const incoming = cleanRows(normalizeCatalog({products:candidates}));
  const initial = basePath ? cleanRows(normalizeCatalog(JSON.parse(await readFile(basePath,'utf8')))) : [];
  const byId = new Map(initial.map(item => [item.id,item]));
  let added = 0;
  let unchanged = 0;
  for (const item of incoming) {
    const prior = byId.get(item.id);
    if (prior) {
      if (reviewKey(prior) !== reviewKey(item)) {
        throw new Error('同一商品编号已有不同内容，请人工核对后再更新');
      }
      unchanged++;
    } else {
      byId.set(item.id,item);
      added++;
    }
  }
  const products = [...byId.values()];
  process.stdout.write(JSON.stringify({products}, null, 2) + '\n');
  process.stderr.write(`目录格式通过：原有 ${initial.length} 件，新增 ${added} 件，相同 ${unchanged} 件。${'\n'}分类：${catalogSummary(products)}；缺图：${products.filter(p=>!p.image).length} 件。仍需人工核对商品及推广授权。${'\n'}`);
} catch (error) {
  process.stderr.write('目录未生成：' + (error instanceof SyntaxError ? 'JSON 格式错误' : error.message) + '\n');
  process.exitCode = 1;
}
