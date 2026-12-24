import {preview} from 'vite'
import {spawn} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const dir='scratch/universe/'
const server=await preview({preview:{port:5277,host:'127.0.0.1'}})
const url=server.resolvedUrls.local[0]
const profile=path.join(os.tmpdir(),'universe-profile')
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--enable-unsafe-swiftshader','--no-first-run','--user-data-dir='+profile,'--remote-debugging-port=9417','about:blank'],{windowsHide:true,stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
try {
let pages
for(let i=0;i<50&&!pages;i++){await sleep(150);pages=await fetch('http://127.0.0.1:9417/json').then(r=>r.json()).catch(()=>null)}
const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
await new Promise(r=>ws.onopen=r)
let id=0
const calls=new Map()
ws.onmessage=({data})=>{let d=JSON.parse(data);if(d.method==="Runtime.consoleAPICalled")console.log(d.params.args[0].value);if(d.id)calls.get(d.id)(d.result);if(d.method==='Runtime.exceptionThrown') console.log(d.params.exceptionDetails.exception.description)}
function send(method,params={}){return new Promise(r=>{calls.set(++id,r);ws.send(JSON.stringify({id,method,params}))})}
async function run(expression){let v=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception.description);return v.result.value}
async function open(file,ready){
await send('Page.navigate',{url:url+file})
for(let j=0;j<100;j++){await sleep(200);if(await run(ready))return}
throw Error('timeout '+await run('document.body.innerText.slice(0,300)'))}
await send('Runtime.enable')

const mobile=process.argv.includes('mobile')
const mode=mobile?'mobile':'desktop'
const width=mobile?844:1280,height=mobile?390:720
await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:mobile?2:1,mobile})
if(mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true})
await send('Page.enable')
await open('','!!window.__SET_STAGE__')
await run("window.__SET_STAGE__('EXTENDED_ENDING')")
for(let i=0;i<120&&!await run('!!window.__START_AUTOMATIC_FINALE__');i++)await sleep(100)
await run("window.__START_AUTOMATIC_FINALE__()")
for(let j=0;j<100&&!await run("!!window.__FINALE_TIMELINE__");j++)await sleep(150)
await run("window.__FINALE_TIMELINE__.progress(1);true")
await sleep(700)
console.log(await run(`(()=>{
window.section=document.querySelector('[data-section="universe-of-memories"]')
window.track=section.parentElement
window.jump=t=>{track.scrollTop=section.offsetTop+t*innerHeight}
jump(.2)
return [section.offsetTop,section.offsetHeight,track.clientHeight,window.__IS_FINALE_PINNED__,document.fonts.status]
})()`))
await sleep(1300)
console.log(await run(`[...section.querySelectorAll('canvas')].map(c=>[c.width,c.height,c.clientWidth,c.clientHeight,section.getBoundingClientRect().top,track.scrollTop,window.__UNIVERSE_PROGRESS__])`))
async function shot(t,label){
 const state=await run(`(async()=>{jump(${t});await new Promise(r=>setTimeout(r,230));return [window.__UNIVERSE_PROGRESS__,section.firstChild.getBoundingClientRect().top]})()`)
 console.log(t,state)
 const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:87})
 fs.writeFileSync(dir+mode+label+'.jpg',Buffer.from(data,'base64'))
}
if(!process.argv.includes('record')){
 for(const [i,t] of [1,3.99,4.42,6,10.8,15.6,20.4,25.2,28.45,30.7,31.8,32.2,30.7,15.6,6,1].entries())await shot(t,i)
 const stats=await run(`(async()=>{
 const durations=[],delta=[]; jump(0); await new Promise(r=>setTimeout(r,180)); const glctx=section.querySelector("canvas").getContext("webgl2");const draw=glctx.drawArrays;let draws=0;glctx.drawArrays=function(...args){draws++;return draw.apply(this,args)}
 let prev
 for(let i=0;i<241;i++){
   const now=await new Promise(requestAnimationFrame)
   if(prev) durations.push(now-prev)
   prev=now
   if(i>0)delta.push(Math.abs((window.__UNIVERSE_PROGRESS__||0)*32-(i-1)*32/240))
   jump(i*32/240)
 }
 durations.sort((a,b)=>a-b)
 const gl=section.querySelector('canvas').getContext('webgl2')
 return {draws,fps:240000/durations.reduce((a,b)=>a+b),median:durations[120],p95:durations[228],maxLag:Math.max(...delta),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),resolution:[innerWidth,innerHeight,devicePixelRatio],mobile:!!navigator.maxTouchPoints}
})()`)
 console.log(stats)
 fs.writeFileSync(dir+mode+'.json',JSON.stringify(stats))
}else await (await import('./record.mjs')).record({send,run,sleep,ws,dir})
send('Browser.close');await sleep(200)
}catch(err){console.error(err);process.exitCode=1}finally{chrome.kill();process.exit()}
