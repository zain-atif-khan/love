import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'

// Capture the rendered page at deterministic scroll offsets. Hold the reading
// frames as stills, avoiding redundant captures of the same composition.
export async function record({send,run,dir}){
 const fps=30
 const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-an','-pix_fmt','yuv420p','-vcodec','libx264','-preset','veryfast','-crf','16','-movflags','+faststart',dir+'universe.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(encoder,'close')
 let last=null, image, failures=0
 try{
 for(let i=0;i<=32*60;i++){
   const time=i/60
   const leg=(time-3)%4.8
   const still=time>=3&&time<27&&leg>2.21&&leg<4.07?'memory'+Math.floor((time-3)/4.8):time>3+27.15&&time<31.34?'heart':time>.76&&time<2.11?'opening':null
   if(!still||still!==last){
    const progress=await run(`(async()=>{jump(${time});for(let i=0;i<6;i++){await new Promise(requestAnimationFrame);if(Math.abs(window.__UNIVERSE_PROGRESS__*32-${time})<.003)break}return window.__UNIVERSE_PROGRESS__})()`)
    if(Math.abs(progress*32-time)>.005 && ++failures>3)throw Error('progress mismatch '+time+' '+progress)
    const snap=await send('Page.captureScreenshot',{format:'jpeg',quality:94,optimizeForSpeed:true})
    image=Buffer.from(snap.data,'base64')
    if(still&&last!==still)fs.writeFileSync(dir+still+'.jpg',image)
   }
   last=still
   if(!encoder.stdin.write(image))await once(encoder.stdin,'drain')
   if(i%240===0)console.log('Recorded through viewport',time)
 }
 }finally{encoder.stdin.end()}
 const [exit]=await done
 if(exit)throw Error('ffmpeg '+exit)
}
