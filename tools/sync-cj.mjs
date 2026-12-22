import {collectCJ,createCJClient} from '../src/providers/cj.mjs';
import {writeFile} from 'node:fs/promises';
try{
 const output=process.argv[2];
 if(!output||process.argv.length!==3||/catalog\.json$/i.test(output))throw new Error('用法：node tools/sync-cj.mjs /path/private-review.json（禁止写入正式目录）');
 const result=await collectCJ(createCJClient({apiKey:process.env.CJ_API_KEY,accessToken:process.env.CJ_ACCESS_TOKEN}));
 if(!result.products.length)throw new Error('没有符合类目且具备已核实库存的商品');
 await writeFile(output,JSON.stringify(result,null,2)+'\n',{mode:0o600,flag:'wx'});
 console.log('已取得 '+result.products.length+' 件真实供应商商品，待图片授权、配送、零售价核验。未发布或下单。');
}catch(e){console.error(e.message);process.exitCode=1}
