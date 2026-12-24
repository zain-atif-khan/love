import { ease, mix, randomSequence } from './memorySpace'
import { UNIVERSE_CONFIG } from '../config/memoriesConfig'

const serif = '"Cormorant Garamond", Georgia, serif'
const blush = '#ffb0c3'

function surface(w,h,dpr=1) {
  const c=document.createElement('canvas')
  c.width=Math.ceil(w*dpr)
  c.height=Math.ceil(h*dpr)
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.scale(dpr,dpr)
  return ctx
}

export function composition(layout,w,h) {
  const portrait=w<h
  const stacked=portrait || layout==='wide' || layout==='center'
  const offset=layout==='offset'
  const height=stacked ? Math.min(h*(portrait?.45:.52),w*(portrait?.84:.39)) :
    Math.min(h*(offset?.79:.71),w*.55)
  const width=height*(layout==='wide'?1.57:layout==='center'?1.46:offset?.87:.78)
  const pw=Math.min(width,w*.86)
  const side=layout==='right'?1:-1
  const gap=Math.min(w*.072,h*.13)
  const tw=stacked?w*.9:Math.min(w*.42,h*.78)
  return {
    x:stacked?w/2:w/2+side*(tw+gap)/2,
    y:stacked?h*(portrait?.31:.34):h*.49,
    pw,ph:height,tw,
    tx:stacked?w/2:w/2-side*(pw+gap)/2,
    ty:stacked?h*(portrait?.72:.772):h*(offset?.61:.49),
    align:stacked?'center':side>0?'right':'left',
    stacked
  }
}

// One rasterization per text block and size. The same pixels seed the exit.
export function lettering(memory,layout,w,h,dpr) {
  const intro=memory==='intro', closing=memory==='closing'
  const short=intro||closing
  const {tx,ty,tw,align,stacked}=short ?
    {tx:w/2,ty:h*(intro?.5:.815),tw:w*.92,align:'center'} : layout
  const unit=Math.min(h,w*.84)
  const headline=Math.min(64,Math.max(23,unit*(stacked?.061:.075)))
  const body=Math.min(35,Math.max(16,unit*(stacked?.035:.043)))
  const large=Math.min(66,h*.077,w*.061)
  const lines=short ?
    (intro?UNIVERSE_CONFIG.openingLines:[UNIVERSE_CONFIG.closingLine]).map(t=>[t,large,blush]) :
    [[memory.date.toUpperCase(),Math.max(10,Math.min(14,unit*.019)),blush],
     [memory.title,headline,blush],[memory.message,body,'#fff1ec']]
  const tmp=surface(1,1)
  const rows=[]
  let height=0
  for (const [index,[text,size,color]] of lines.entries()) {
    const font=!short && index===0 ? '500 '+size+'px Georgia, serif' :
      'italic 500 '+size+'px '+serif
    tmp.font=font
    const words=text.split(' ')
    let row=''
    const lineHeight=size*(short?1.33:1.16)
    if(index && !short) height+=Math.min(20,h*.019)
    function add() {
      rows.push({font,color,row,y:height+lineHeight/2,tracked:!short&&index===0})
      height+=lineHeight
    }
    for(const word of words) {
      if(row && tmp.measureText(row+' '+word).width>tw-12) {add();row=''}
      row+=(row?' ':'')+word
    }
    add()
  }
  const maxHeight=short?h*.75:stacked?h*(w<h?.39:.35):h*.67
  const fit=Math.min(1,maxHeight/height)
  const bh=height+24
  const ctx=surface(tw+18,bh,dpr)
  ctx.textBaseline='middle'
  ctx.textAlign=align
  for(const {font,color,row,y,tracked} of rows) {
    ctx.font=font
    ctx.fillStyle=color
    ctx.letterSpacing=tracked?'2px':'0px'
    ctx.fillText(row,align==='center'?tw/2+9:align==='right'?tw+9:9,y+12,tw)
  }
  return {canvas:ctx.canvas,x:tx-(tw+18)*fit/2,y:ty-bh*fit/2,w:(tw+18)*fit,h:bh*fit}
}

function sample(block,isPhoto) {
  const {canvas,w,h}=block
  const ctx=canvas.getContext('2d')
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
  const rand=randomSequence(729)
  const step=Math.max(1,Math.round(Math.sqrt(canvas.width*canvas.height/(isPhoto?3800:32000))))
  const dots=[]
  for(let y=0;y<canvas.height;y+=step) for(let x=0;x<canvas.width;x+=step) {
    const k=4*(y*canvas.width+x)
    if(pixels[k+3]<80) continue
    dots.push([x*w/canvas.width,y*h/canvas.height,rand()-.5,rand(),
      isPhoto?'rgb('+pixels[k]+','+pixels[k+1]+','+pixels[k+2]+')':blush])
  }
  return dots
}

export function textFrame(ctx,block,appear,exit) {
  if(appear<=0||exit>=1) return
  const {canvas,x,y,w,h}=block
  ctx.save()
  ctx.globalAlpha=appear*(1-ease(0,.55,exit))
  ctx.drawImage(canvas,x,y+10*(1-appear),w,h)
  if(exit>0) {
    block.dots??=sample(block,false)
    ctx.fillStyle=blush
    ctx.globalAlpha=Math.sin(Math.PI*exit)*.9
    for(const [u,v,a,b] of block.dots) {
      ctx.fillRect(x+u+a*exit*w*.38,y+v-exit*(25+b*100),1+b,1+b)
    }
  }
  ctx.restore()
}

export function preparePhoto(image,layout,dpr) {
  const {pw,ph}=layout
  const raster=surface(pw,ph,dpr)
  const scale=Math.max(pw/image.naturalWidth,ph/image.naturalHeight)
  const width=image.naturalWidth*scale,height=image.naturalHeight*scale
  raster.drawImage(image,(pw-width)/2,(ph-height)*.34,width,height)
  const block={canvas:raster.canvas,w:pw,h:ph}
  return {...block,dots:sample(block,true)}
}

export function photoFrame(ctx,frame,star,form,exit) {
  if(!frame||form<=0||exit>=1) return
  const {canvas,w,h,dots}=frame
  const gather=ease(0,.68,form)
  const expand=.015+.985*gather
  const reveal=ease(.32,1,form)
  const collapse=1-ease(.13,1,exit)
  ctx.save()
  ctx.translate(star.x,star.y)
  const size=mix(.76,1,reveal)*collapse
  ctx.globalAlpha=reveal*(1-ease(0,.6,exit))
  ctx.drawImage(canvas,-w*size/2,-h*size/2,w*size,h*size)
  if(form<1||exit>0) {
    ctx.globalAlpha=Math.min(1,ease(0,.35,form)*(1-reveal)+Math.sin(Math.PI*exit))
    for (const [u,v,a,b,color] of dots) {
      const dx=u-w/2,dy=v-h/2
      const radius=Math.max(Math.abs(dx)/w,Math.abs(dy)/h)*2
      const edge=mix(1/Math.max(.02,radius),1,ease(.38,.9,form))
      const scale=expand*edge*collapse
      const drift=Math.sin(Math.PI*exit)+.22*Math.sin(Math.PI*gather)
      ctx.fillStyle=form<.38+b*.35?blush:color
      const r=.65+ease(.42,.85,form)*(.35+b*1.5)
      ctx.fillRect(dx*scale+a*drift*70,dy*scale+(b-.5)*drift*65,r,r)
    }
  }
  ctx.restore()
}

export function spark(ctx,x,y,r,alpha) {
  if(alpha<=0 || r<=0) return
  const halo=ctx.createRadialGradient(x,y,0,x,y,r*6)
  halo.addColorStop(0,'#fff6ea')
  halo.addColorStop(.13,'#ffc1cf')
  halo.addColorStop(.35,'#ff799c55')
  halo.addColorStop(1,'#ff5f9200')
  ctx.save()
  ctx.globalAlpha=Math.min(alpha,1)
  ctx.fillStyle=halo
  ctx.fillRect(x-r*6,y-r*6,r*12,r*12)
  ctx.fillStyle='#fff9ee'
  ctx.beginPath()
  ctx.arc(x,y,r*.63,0,Math.PI*2)
  ctx.fill()
  ctx.restore()
}

export function constellation() {
  const rand=randomSequence(321)
  const points=Array.from({length:1000},(_,i)=>{
    const t=i*Math.PI/500
    const jitter=i%4===0?0:(rand()-.5)*.085
    return {
      x:Math.sin(t)**3+jitter,
      y:-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2)/16+jitter,
      depth:rand(),sx:rand()-.5,sy:rand()-.5
    }
  })
  const principal=[883,683,118,315,500]
  return (ctx,w,h,time,stars)=>{
    const join=ease(.75,2.05,time)
    const pulse=Math.sin(Math.PI*ease(2.1,2.58,time))
    const exit=ease(4.36,5,time)
    const r=Math.min(w*.36,h*.315)*(1+.044*pulse)
    const alpha=1-exit
    const cx=w/2,cy=h*.426
    ctx.save()
    ctx.fillStyle=blush
    for(const p of points) {
      const f=ease(.7+p.depth*.56,1.95+p.depth*.14,time)
      const size=.8+p.depth*1.55
      ctx.globalAlpha=alpha*f*(.23+.74*p.depth)
      ctx.fillRect(cx+mix(p.sx*w,p.x*r,f)+p.sx*exit*r,
        cy+mix(p.sy*h,p.y*r,f)+p.sy*exit*r,size,size)
    }
    ctx.strokeStyle='#ffadc2'
    ctx.globalAlpha=alpha*.5
    ctx.lineWidth=.8
    ctx.beginPath()
    for(let i=0;i<=1000*ease(1.27,2.09,time);i+=4) {
      const p=points[i%1000]
      ctx.lineTo(cx+p.x*r,cy+p.y*r)
    }
    ctx.stroke()
    for(let i=0;i<1000;i+=40) {
      const p=points[i]
      spark(ctx,cx+p.x*r,cy+p.y*r,1.45,alpha*join)
    }
    stars.forEach((s,i)=>{
      if(!s) return
      const p=points[principal[i]]
      spark(ctx,mix(s.x,cx+p.x*r,join),mix(s.y,cy+p.y*r,join),mix(i===stars.length-1?8:3,4.5,join)+pulse,
        alpha*(i===stars.length-1?1:ease(0,.5,time))*ease(1,3,s.distance))
    })
    ctx.restore()
  }
}
