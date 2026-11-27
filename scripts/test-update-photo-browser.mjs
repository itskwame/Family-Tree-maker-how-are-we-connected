import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import sharp from 'sharp';
import assert from 'node:assert/strict';
await sharp(randomBytes(1400*1400*3),{raw:{width:1400,height:1400,channels:3}}).png().toFile('tmp/update-transport.png');
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5298,strictPort:true}});await server.listen();
const browser=await chromium.launch({channel:'chrome',headless:true}),checks=[];
try{for(const width of [1280,390]){
 const page=await browser.newPage({viewport:{width,height:900}});await page.goto('http://127.0.0.1:5298/tmp/update-transport.png');
 const result=await page.evaluate(async()=>{const {preparePhoto}=await import('/src/phase6/prepare-photo.mjs');const blob=await fetch('/tmp/update-transport.png').then(r=>r.blob());const file=new File([blob],'synthetic.png',{type:'image/png'}),prepared=await preparePhoto(file);let rejected=false;try{await preparePhoto(new File([new Uint8Array(8*1024*1024+1)],'large.jpg',{type:'image/jpeg'}))}catch{rejected=true}return {sourceBytes:file.size,preparedBytes:prepared.size,rejectedOver8MiB:rejected}});
 assert(result.sourceBytes>4000000);assert(result.preparedBytes<=4000000);assert(result.rejectedOver8MiB);checks.push({width,...result});await page.close();
}writeFileSync('output/hosted-update/photo-browser-tests.json',JSON.stringify({checks,hostedUploads:0},null,2));console.log('PASS desktop and mobile photo preparation and oversized-file rejection');}
finally{await browser.close();await server.close()}
