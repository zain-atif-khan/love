import {createServer} from 'vite'
import {spawn} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const dir='scratch/bouquet-motion/'
const server=await createServer({configFile:false,oxc:{jsx:{runtime:"automatic"}},optimizeDeps:{entries:['index.html'],noDiscovery:true,include:['three','react','react-dom/client','react/jsx-dev-runtime','@react-three/fiber','gsap']},server:{hmr:false,watch:null,host:'127.0.0.1',port:5274,open:false}})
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
if(process.argv.includes('mounted')){
  await send('Emulation.setDeviceMetricsOverride',{width:1200,height:1300,deviceScaleFactor:1,mobile:false})
  await open('mounted.html','document.querySelector("canvas")?.width===1200')
  for (const [stage,wait] of [['start',0],['green',3200],['first',4200],['sides',2600],['zoom',5500],['caption',1700],['end',4500]]) {
    await sleep(wait)
    const shot=await run(`(()=>{const c=document.createElement('canvas');c.width=540;c.height=585;c.getContext('2d').drawImage(document.querySelector('canvas'),0,0,540,585);return c.toDataURL().split(',')[1]})()`)
    fs.writeFileSync(dir+stage+'.png',Buffer.from(shot,'base64'))
  }
  const image=Buffer.from(await run('document.querySelector("canvas").toDataURL().split(",")[1]'),'base64')
  console.log('Mounted match',image.equals(fs.readFileSync(dir+'full.png')))
  fs.writeFileSync(dir+'mounted.png',image)
  send("Browser.close");await sleep(250);throw "done"
}
await open('test.html','!!window.report')
const report=await run('report')
if(report.langs.length!==143 || report.langs.some(x=>!report.mapping.some(m=>m.language===x.id)))throw Error('Missing language')
const data=Buffer.from(await run('binary()'),'base64')
if(data.length!==8*report.count) throw Error('Invalid geometry')
fs.writeFileSync('src/scene/bouquet143.points',data)
const groups=[]
for(const {group,part,points} of report.mapping){
 let row=groups.at(-1)
 if(!row||row[0]!==group||row[1]!==part)groups.push(row=[group,part,[]])
 row[2].push(points)
}
fs.writeFileSync('src/scene/bouquetPhrases.json','[\n'+groups.map(row=>JSON.stringify(row)).join(',\n')+'\n]'.trim())
report.unpack=await run(`(async()=>{
 const {decode}=await import('/src/scene/decodeBouquet.js')
 const raw=Uint8Array.from(atob(binary()),c=>c.charCodeAt(0))
 const start=performance.now()
 const geometry=decode(raw.buffer)
 const time=performance.now()-start
 const {bouquetRenderer}=await import('/src/scene/createBouquet.js')
 const canvas=document.getElementById('frame')
 app.dispose()
 window.app=bouquetRenderer(canvas,geometry)
 window.shot=(...args)=>{window.app.draw(...args);return canvas.toDataURL().split(',')[1]}
 return time
})()`)
console.log(report.build,report.count,report.mapping.length,new Set(report.mapping.map(m=>m.language)).size)
fs.writeFileSync(dir+'audit.json',JSON.stringify(report))
for(const [name,args] of Object.entries({full:[1200,1300],preview:[720,780],crown:[1200,900,[340,40,540,405]],petal:[1152,640,[363,170,288,160]],letters:[1100,650,[490,187,110,65]]})){
fs.writeFileSync(dir+name+'.png',Buffer.from(await run('shot(...'+JSON.stringify(args)+')'),'base64'))}
if(process.argv.includes('bench'))await (await import('./bench.mjs')).bench({run,open,send,dir})
send('Browser.close');await sleep(200)
}catch(err){if(err!=='done'){console.error(err);process.exitCode=1}}finally{chrome.kill();process.exit()}










