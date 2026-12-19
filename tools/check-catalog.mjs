import { readFile } from 'node:fs/promises';
import { normalizeCatalog } from '../public/catalog.mjs';

// Import only supplier data with approved publication and promotion rights.
// Usage: node tools/check-catalog.mjs approved-export.json > catalog.review.json
// Review the output before replacing public/catalog.json; nothing is published automatically.
const path = process.argv[2];
try {
  if (!path || process.argv.length !== 3) throw new Error('用法：node tools/check-catalog.mjs 已获准供货目录.json');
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
  const products = normalizeCatalog({products:candidates}).map(({currency, ...item}) => 
    item.price === null ? {...item, currency: undefined} : {...item, currency}
  );
  process.stdout.write(JSON.stringify({products}, null, 2) + '\n');
  process.stderr.write('通过格式校验：' + products.length + ' 条；发布前仍需核对供应商及推广授权。\n');
} catch (error) {
  process.stderr.write('目录未生成：' + (error instanceof SyntaxError ? 'JSON 格式错误' : error.message) + '\n');
  process.exitCode = 1;
}
