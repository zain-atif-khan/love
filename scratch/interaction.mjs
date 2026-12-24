import {execFileSync} from 'node:child_process'
﻿import {createServer} from 'vite'
import {spawn} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const dir='scratch/bouquet-static/'
const server=await createServer({configFile:false,plugins:process.argv[2]==='restored'?[{name:'original',enforce:'pre',load(id){if(id.endsWith('/scene/loveStoryShaders.js'))return execFileSync('git',['show','10aed44:src/scene/loveStoryShaders.js'],{encoding:'utf8'})}}]:[],oxc:{jsx:{runtime:"automatic"}},optimizeDeps:{entries:['index.html'],noDiscovery:true,include:['three','react','react-dom/client','react/jsx-dev-runtime','@react-three/fiber','gsap']},server:{hmr:false,watch:null,host:'127.0.0.1',port:5274,open:false}})
await server.listen()
const url=server.resolvedUrls.local[0]+dir
const profile=path.join(os.tmpdir(),'bouquet-audit-static')
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--enable-unsafe-swiftshader','--no-first-run','--user-data-dir='+profile,'--remote-debugging-port=9394','about:blank'],{windowsHide:true,stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
try {
let pages
for(let i=0;i<50&&!pages;i++){await sleep(150);pages=await fetch('http://127.0.0.1:9394/json').then(r=>r.json()).catch(()=>null)}
const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
await new Promise(r=>ws.onopen=r)
let id=0
const calls=new Map()
ws.onmessage=({data})=>{let d=JSON.parse(data);if(d.id)calls.get(d.id)(d.result);if(d.method==='Runtime.exceptionThrown') console.log(d.params.exceptionDetails.exception.description)}
function send(method,params={}){return new Promise(r=>{calls.set(++id,r);ws.send(JSON.stringify({id,method,params}))})}
async function run(expression){let v=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception.description);return v.result.value}
async function open(file,ready){
await send('Page.navigate',{url:url+file})
for(let j=0;j<100;j++){await sleep(200);if(await run(ready))return}
throw Error('timeout '+await run('document.body.innerText.slice(0,300)'))}
await send('Runtime.enable')

await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
await open('story.html','!!window.__LOVE_STORY_TL__ && !!window.__LOVE_STORY_RENDER__')
for(const [name,t] of Object.entries({forming:3.3,rose:4.6,grip:7.7,rest:17,lift:19.7,offer:21.2,reach:23.1,touch:23.75,full:23.1,wave:24,firstPulse:24.32,second:24.7,after:25.2,dissolve:27.5,end:30.3})){
const img=await run(`(()=>{__LOVE_STORY_TL__.pause().seek(${t},true);__LOVE_STORY_STATE__.freeze=1; __LOVE_STORY_RENDER__();const c=document.createElement('canvas');c.width=960;c.height=540;const ctx=c.getContext('2d');ctx.drawImage(__LOVE_STORY_CANVAS__,...(${['full','dissolve'].includes(name)}?[0,0,1920,1080]:[610,260,640,360]),0,0,960,540);return c.toDataURL().split(',')[1]})()`)
fs.writeFileSync('scratch/'+process.argv[2]+name+'.png',Buffer.from(img,'base64'))}
send('Browser.close');await sleep(200)
}catch(err){console.error(err);process.exitCode=1}finally{chrome.kill();process.exit()}