import {readFile,writeFile} from 'node:fs/promises';
import {approvedCatalog} from '../src/catalog-publish.mjs';
try{
 const [input,output]=process.argv.slice(2);
 if(!input||!output||process.argv.length!==4||/[/\\]public[/\\]/.test(output)||/catalog\.json$/i.test(output))throw new Error('用法：node tools/publish-reviewed.mjs 私密供应目录.json 待发布.review.json');
 const r=approvedCatalog(JSON.parse(await readFile(input,'utf8')));
 await writeFile(output,JSON.stringify(r,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('商品与 SKU 出货报价审核通过：'+r.products.length+' 件。未自动发布。');
}catch(e){console.error(e.message);process.exitCode=1}
