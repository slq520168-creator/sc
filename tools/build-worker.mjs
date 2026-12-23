import {readFile,writeFile} from 'node:fs/promises';
const [release,output]=process.argv.slice(2);
if(!/^[0-9a-f]{7,40}$/.test(release||'')||!output||!output.endsWith('.mjs'))throw new Error('Usage: node tools/build-worker.mjs COMMIT output.mjs');
const files=['index.html','style.css','app.mjs','catalog.mjs','catalog.json','manifest.webmanifest'];
const assets=Object.fromEntries(await Promise.all(files.map(async p=>['/'+p,await readFile(new URL('../public/'+p,import.meta.url),'utf8')])));
const photos=JSON.parse(await readFile(new URL('../public/editorial.json',import.meta.url),'utf8'));
for(const name of ['hero','bra','briefs','lingerie','cotton','soft','daily','lace']){
 const path='/editorial/'+name+'.webp',content=photos[path];
 if(typeof content!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(content)||Buffer.from(content,'base64').toString('ascii',8,12)!=='WEBP')throw new Error('Invalid editorial photo: '+name);
 assets[path]=content;
}
const guide=JSON.parse(await readFile(new URL('../public/size-guide.json',import.meta.url),'utf8'));
if(typeof guide!=='string'||Buffer.from(guide,'base64').toString('ascii',8,12)!=='WEBP')throw new Error('Invalid size guide image');
assets['/size-guide.webp']=guide;
const icons=JSON.parse(await readFile(new URL('../public/pwa-icons.json',import.meta.url),'utf8'));
for(const size of [180,192,512]){const key='/icon-'+size+'.png',x=icons[key];const bytes=Buffer.from(x||'','base64');if(bytes.toString('hex',0,8)!=='89504e470d0a1a0a'||bytes.readUInt32BE(16)!==size||bytes.readUInt32BE(20)!==size)throw new Error('Invalid icon '+key);assets[key]=x}
const tag=process.env.SC_MITGO_VERIFICATION;
if(tag&&/^[A-Za-z0-9-]{1,100}$/.test(tag))assets['/index.html']=assets['/index.html'].replace('<head>','<head><meta name="mitgo-verification" content="'+tag+'"/>');
await writeFile(output,'import {createWorker} from "./src/worker-runtime.mjs";\nexport default createWorker('+JSON.stringify(assets)+','+JSON.stringify(release)+');\n');
