import {mkdirSync,copyFileSync,writeFileSync,readFileSync} from 'node:fs';
import {dirname} from 'node:path';
const dest='output/hosted-update/linux-package';mkdirSync(dest,{recursive:true});
const files=['server/media-handler.mjs','server/media-maintenance.mjs','scripts/image-policy.mjs','deployment/netlify/functions/upload.mjs','deployment/netlify/functions/maintenance.mjs'];
for(const f of files){mkdirSync(dirname(dest+'/'+f),{recursive:true});copyFileSync(f,dest+'/'+f)}
const version=n=>JSON.parse(readFileSync('node_modules/'+n+'/package.json')).version;
writeFileSync(dest+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{sharp:version('sharp'),'@supabase/supabase-js':version('@supabase/supabase-js'),'@netlify/zip-it-and-ship-it':'16.6.0'}}));
writeFileSync(dest+'/validate.mjs',`import assert from 'node:assert/strict';
import sharp from 'sharp';import {optimizePhoto} from './scripts/image-policy.mjs';
import {zipFunctions} from '@netlify/zip-it-and-ship-it';import {writeFileSync} from 'node:fs';
assert.equal(process.platform,'linux');assert.equal(process.arch,'x64');
const input=await sharp({create:{width:2200,height:1800,channels:3,background:'#436c60'}}).jpeg().withMetadata().toBuffer();
const image=await optimizePhoto(input);assert(image.bytes<=500000);assert(image.width<=1600);assert(!(await sharp(image.image).metadata()).exif);
const archives=await zipFunctions('deployment/netlify/functions','functions-dist',{basePath:process.cwd(),archiveFormat:'zip',config:{'*':{nodeBundler:'esbuild',externalNodeModules:['sharp'],nodeVersion:'22.x'}}});
writeFileSync('validation.json',JSON.stringify({platform:process.platform,arch:process.arch,node:process.version,sharp:sharp.versions.sharp,compressedBytes:image.bytes,metadataRemoved:true,functions:archives.map(a=>({name:a.name,runtime:a.runtime,size:a.size}))},null,2));console.log('PASS Linux Sharp compression, metadata removal and Netlify function packaging');
`);
console.log('Prepared isolated Linux package; no credentials or family data included.');
