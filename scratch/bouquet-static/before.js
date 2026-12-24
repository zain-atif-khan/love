import { LANGUAGES_143 } from '/src/config/languages143.js'

const smooth = x => {
  const t = Math.min(1, Math.max(0, x))
  return t*t*(3-2*t)
}

// Coordinates in a 760 x 1040 portrait. Each sprite keeps its original script shaping.
export function createBouquet(canvas) {
  const ctx = canvas.getContext('2d')
  // Allocate another sheet only when the measured glyphs exhaust a page.
  let ink, left = 0, top = 0, rowHeight = 0
  function newPage() {
    const page = document.createElement('canvas')
    page.width = 2048
    page.height = 1024
    ink = page.getContext('2d')
    left = top = rowHeight = 0
  }
  newPage()
  const particles = []
  const cache = new Map()

  let index = 0, seed = 143
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const next = () => LANGUAGES_143[index++ % 143].text

  function word(text, x, y, angle, size, color, time, alpha = 1, limit = Infinity) {
    const px = size > 16 ? 80 : 20
    const key = text + color + px
    let sprite = cache.get(key)
    if (!sprite) {
      ink.font = 'italic ' + px + 'px Georgia, "Times New Roman", serif'
      ink.textBaseline = 'middle'
      const width = Math.ceil(ink.measureText(text).width + px*.5)
      if (left + width > ink.canvas.width) {
        left = 0
        top += rowHeight
        rowHeight = 0
      }
      if (top + px*1.5 > ink.canvas.height) {
        const font = ink.font
        newPage()
        ink.font = font
        ink.textBaseline = 'middle'
      }
      rowHeight = Math.max(rowHeight, px*1.5+2)
      ink.fillStyle = color
      ink.fillText(text, left + px*.2, top + px*.75)
      sprite = [ink.canvas, left, top, width, px*1.5]
      cache.set(key, sprite)
      left += width
    }
    const scale = Math.min(size/px, limit/sprite[3])
    particles.push({sprite, x, y, angle, w:sprite[3]*scale, h:sprite[4]*scale,
      alpha, start:time + random()*.38, dx:random()*600-300, dy:random()*480-240})
  }

  // Fit consecutive phrases along a curve using approximate arc length.
  function strand(path, size, color, time, alpha = 1) {
    let [x,y] = path(0)
    for (let i=1; i<=100; i++) {
      const [u,v] = path(i/100)
      const length = Math.hypot(u-x,v-y)
      if (length < size*4 && i < 100) continue
      if (length > size*1.6) {
        let a = Math.atan2(v-y,u-x)
        if (Math.cos(a)<0) a += Math.PI
        word(next(), (u+x)/2, (v+y)/2, a, size, color, time+i*.003, alpha, length*1.06)
      }
      x=u; y=v
    }
  }

  function rose(cx,cy,r,tilt,label,secondary,delay) {
    const point = (x,y) => [cx+r*(x*Math.cos(tilt)-y*Math.sin(tilt)),
      cy+r*(x*Math.sin(tilt)+y*Math.cos(tilt))]
    // Offset the whorls and roll each lip outward at its midpoint.
    for (let layer=0; layer<7; layer++) {
      const radius = [.14,.29,.46,.65,.82,.94,.83][layer]
      const count = [2,3,4,5,6,5,4][layer]
      for (let j=0; j<count; j++) {
        const mid = (j/count)*Math.PI*2 + layer*2.38
        const front = Math.sin(mid)
        const time = delay + layer*.32 + j*.085
        for (let row=0; row<5; row++) {
          const path = t => {
            const a = mid+(t-.5)*6.5/count
            const roll = Math.sin(t*Math.PI)
            const rad = radius*(.91+.13*roll) - row*.018
            const depth = Math.max(0,layer-3)
            const x = rad*Math.cos(a)
            const y = -.38 + depth*.215 + rad*.45*Math.sin(a)
              - .065*roll + row*.026 + .017*Math.sin(4*a+layer)
            return point(x,y)
          }
          if (layer>=4 && front < -.45) continue
          if (front>.48 && (layer===4 || layer===5)) continue
          strand(path, r*(row===0?.078:.041), row===0?'#ff8596':row===1?'#ff244e':'#de123c',
            time, row===0?.96:.98-row*.105)
        }
      }
    }
    // The broad front folds carry longer, readable lines.
    for (let k=0;k<4;k++) {
      const span = [.68,.89,.76,.51][k]
      for(let row=0;row<5;row++) {
        const path = t => {
          const u = t*2-1
          return point(span*u, [.00,.34,.56,.73][k] - (.22+k*.012)*u*u
            + .046*Math.sin(4*u+k*3) + row*.022)
        }
        if(k===2 && row<3) continue
        strand(path,r*(row===0?.078:.043), row===0?'#ff9aaa':row===1?'#ff3055':'#a50325',
          delay+1.6+k*.22,1-row*.16)
      }
    }
    word(label,...point(0,.18),tilt-.055,r*.235,'#fff1e9',delay+1.9,1,r*1.26)
    word(secondary,...point(0,.49),tilt+.03,r*.115,'#ffc3cc',delay+2.1,1,r*.83)
  }

  rose(380,164,185,-.06,'I love you','我爱你',0)
  rose(170,306,128,-.22,'Te amo','أحبك',.43)
  rose(590,306,128,.22,'Ti amo','愛してる',.62)
  rose(263,443,125,-.12,'사랑해','Eu te amo',.95)
  rose(497,443,125,.12,'Ich liebe dich','Je t’aime',1.12)

  for (const side of [-1,1]) {
    for (const [spread,height] of [[155,530],[95,536],[31,307]]) {
      for(let i=-1;i<=1;i++) strand(t=>[
        380+side*spread*(1-t)**2+side*8+i*5,height+(672-height)*t
      ],i?5:10,i?'#466810':'#accc50',4.6,.87)
      strand(t=>[380-side*(9+spread*.29*t),675+166*t],8,'#99b936',5)
    }
    for(const [x,y,w,h,bend] of [[181,515,137,-100,28],[287,573,210,-20,43],[336,642,135,29,37]]) {
      for(let i=-4;i<=4;i++) {
        if(Math.abs(i)<3 && i!==0) continue
        strand(t=>[380+side*(x===181?200+w*t:380-x+w*t),
          y+h*t+(i*bend/4-20)*Math.sin(Math.PI*t)],i?6:9,i?'#759b1b':'#cfe478',4.95,i?1:.75)
      }
      if(x===287) word(side<0?'Te amo':'Je t’aime',380+side*(380-x+w*.52),y+h*.5-7,
        side*h/w,15,'#e2eea2',5.25)
    }
    for(let i=-1;i<=1;i++) {
      strand(t=>[380+side*108*Math.sin(Math.PI*t),672-28*Math.sin(2*Math.PI*t)-14*Math.sin(Math.PI*t)+i*5],
        i?5:12,i?'#dc627d':'#ffd0d5',5.85)
      strand(t=>[380+side*(108*Math.sin(t*2)+12*Math.sin(t*6))+i*5,672+148*t],
        i?5:10,i?'#dc627d':'#ffd0d5',6.1)
    }
  }
  for(let i=0;i<5;i++) strand(t=>[366+28*t,662+i*5],5,'#ffadbc',6.2)

  // Sample the lettering once so the dust stays fixed during the reveal.
  const caption = document.createElement('canvas')
  caption.width = 1520
  caption.height = 360
  const type = caption.getContext('2d')
  type.textAlign = 'center'
  type.font = 'italic 108px Georgia, serif'
  type.fillStyle = '#ff9ab2'
  type.fillText('143 languages.',760,132)
  type.fillText('One feeling. Only you.',760,278)
  const mask = type.getImageData(0,0,1520,360).data
  type.globalCompositeOperation = 'destination-in'
  type.fillStyle = 'rgba(255,255,255,.48)'
  type.fillRect(0,0,1520,360)
  type.globalCompositeOperation = 'source-over'
  for (let i=0; i<mask.length; i+=4) {
    if (mask[i+3]<100 || random()>.1) continue
    const spread = random()<.09 ? 32 : 3
    type.fillStyle = spread===3 ? '#ffd6da' : '#db426c'
    type.beginPath()
    type.arc(i/4%1520+(random()-.5)*spread,Math.floor(i/6080)+(random()-.5)*spread,
      .6+random()*1.65,0,Math.PI*2)
    type.fill()
  }

  return seconds => {
    const scale = Math.min(canvas.width/760,canvas.height/1040)
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2)
    ctx.clearRect(-canvas.width/scale,-canvas.height/scale,2*canvas.width/scale,2*canvas.height/scale)
    const zoom = .92+.08*smooth((seconds-8.6)/3.5)
    ctx.globalCompositeOperation='lighter'
    ctx.scale(zoom,zoom)
    ctx.translate(-380,-520)
    for(const p of particles) {
      const t = (seconds-p.start)/2
      if(t<=0) continue
      const drift = (1-Math.min(t,1))**3
      ctx.save()
      ctx.globalAlpha = p.alpha*smooth(t*1.3)
      ctx.translate(p.x+p.dx*drift,p.y+p.dy*drift)
      ctx.rotate(p.angle+drift)
      ctx.drawImage(...p.sprite,-p.w/2,-p.h/2,p.w,p.h)
      ctx.restore()
    }
    ctx.globalAlpha = smooth((seconds-11)/1.8)
    if (seconds>11) {
      ctx.shadowColor='#d42752'
      ctx.shadowBlur=8*scale
      ctx.drawImage(caption,0,860,760,180)
      ctx.shadowBlur=0
    }
    ctx.globalAlpha=1
  }
}

