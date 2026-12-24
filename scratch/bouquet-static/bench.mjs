import fs from 'node:fs'
export async function bench({run,open,send,dir}){
 const sample=(draw,gl)=>{
  let buffer=new Uint8Array(4)
  const durations=[]
  for(let i=0;i<25;i++){
   let start=performance.now()
   draw()
   if(gl)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
   if(i>=5)durations.push(performance.now()-start)
  }
  durations.sort((a,b)=>a-b)
  return {median:durations[10],p95:durations[18]}
 }
 const result=await run(`(async()=>{
   const measure=${sample}
   const gl=app.renderer.getContext()
   const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
   const current=measure(()=>app.draw(1200,1300),gl)
   const old=document.createElement('canvas')
   old.width=1200;old.height=1300
   const {createBouquet}=await import('./before.js')
   let n=0;const ctx=old.getContext('2d')
   const draw=createBouquet(old)
   const original=ctx.drawImage.bind(ctx)
   ctx.drawImage=(...args)=>{n++;original(...args)}
   draw(13); ctx.drawImage=original
   const before=measure(()=>{draw(13);ctx.getImageData(0,0,1,1)},null)
   return {gpu,current,before,oldDraws:n,calls:app.renderer.info.render.calls}
 })()`)
 console.log(result)
 await send('Emulation.setDeviceMetricsOverride',{width:1200,height:1300,deviceScaleFactor:1,mobile:false})
 await open('story.html','!!window.__LOVE_STORY_TL__ && !!window.__LOVE_STORY_RENDER__')
 result.story=await run(`(()=>{
   window.__LOVE_STORY_TL__.pause().seek(23.75,true)
   const canvas=window.__LOVE_STORY_CANVAS__
   return {size:[canvas.width,canvas.height],...(${sample})(window.__LOVE_STORY_RENDER__,canvas.getContext('webgl2'))}
 })()`)
 console.log(result.story)
 fs.writeFileSync(dir+'bench.json',JSON.stringify(result))
}
