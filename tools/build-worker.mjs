import {readFile,writeFile} from 'node:fs/promises';
const [release,output]=process.argv.slice(2);
if(!/^[0-9a-f]{7,40}$/.test(release||'')||!output||!output.endsWith('.mjs'))throw new Error('Usage: node tools/build-worker.mjs COMMIT output.mjs');
const files=['index.html','style.css','app.mjs','catalog.mjs','catalog.json'];
const assets=Object.fromEntries(await Promise.all(files.map(async p=>['/'+p,await readFile(new URL('../public/'+p,import.meta.url),'utf8')])));
const tag=process.env.SC_MITGO_VERIFICATION;
if(tag&&/^[A-Za-z0-9-]{1,100}$/.test(tag))assets['/index.html']=assets['/index.html'].replace('<head>','<head><meta name="mitgo-verification" content="'+tag+'"/>');
await writeFile(output,'import {createWorker} from "./src/worker-runtime.mjs";\nexport default createWorker('+JSON.stringify(assets)+','+JSON.stringify(release)+');\n');
