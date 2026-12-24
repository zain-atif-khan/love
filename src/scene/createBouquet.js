import * as THREE from 'three'
import { LANGUAGES_143 } from '../config/languages143.js'
import { layout } from './bouquetGuides.js'
import { assemblyShader, prepareMotion, sequenceEnd } from './bouquetMotion.js'

const byId = new Map(LANGUAGES_143.map(entry => [entry.id, entry]))
const palettes = {
  red: [[139,0,17],[230,6,36],[255,84,97],[255,206,191]],
  green: [[35,50,0],[127,151,12],[177,205,44]],
  pink: [[114,6,33],[235,41,71],[255,145,159]],
  caption: [[255,143,164],[255,194,195]],
}

function glyphSampler() {
  const canvas = document.createElement('canvas')
  canvas.width=1600
  canvas.height=128
  const context=canvas.getContext('2d',{willReadFrequently:true})
  const masks=new Map()
  return (id)=>{
    if(masks.has(id)) return masks.get(id)
    const entry=byId.get(id)
    const text=entry?.text ?? id
    context.direction=entry?.dir ?? 'ltr'
    context.textAlign='left'
    context.textBaseline='middle'
    context.font='italic 64px Georgia, "Times New Roman", serif'
    const width=Math.ceil(context.measureText(text).width)
    context.clearRect(0,0,width+48,128)
    context.fillText(text,24,64)
    const data=context.getImageData(0,0,width+48,128).data
    const result={width,data}
    masks.set(id,result)
    return result
  }
}

// Equal arc distances keep words at an even pitch as a fold turns.
function measure(c) {
  let length=0
  const samples=[]
  for(let i=0;i<=64;i++) {
    const t=i/64,s=1-t
    const axis=k=>s*s*s*c[k]+3*s*s*t*c[k+2]+3*s*t*t*c[k+4]+t*t*t*c[k+6]
    const x=axis(0),y=axis(1)
    if(i) length+=Math.hypot(x-samples[i-1].x,y-samples[i-1].y)
    samples.push({x,y,length})
  }
  return {samples,length}
}

function style(part,shade,light,id) {
  const palette=palettes[shade]
  if (shade==='caption') return [palette[Number(part==='dedication')], .31*light, .67]
  if (part==='face weave') return [[188,6,29],light*2.35,1.1]
  const pitch = id ? .87 : light > .7 ? .86 : 1.34
  if (shade==='red') {
    const tone = light>1.2 ? 3 : light>.73 ? 2 : light>.35 ? 1 : 0
    return [palette[tone],light*[2.35,1.22,.79,.46][tone],pitch]
  }
  const tone = light>.76 ? 2 : light>.36 ? 1 : 0
  const gain = shade==='pink' ? .87 : light>.5 ? .72 : 1.3
  return [palette[tone], light*gain, pitch]
}

export function createBouquet() {
  const sampler=glyphSampler()
  const stencil=document.createElement('canvas')
  stencil.width=1200
  stencil.height=1300
  const mask=stencil.getContext('2d')
  const surfaces=[]
  layout((group,part,c,size,light,id,shade,layer=0)=>{
    surfaces.push({group,part,c,size,light,id,shade,layer})
  },(path,matrix,layer)=>{
    // Red stores bloom depth with clearance. Green clips the stems inside the rim.
    mask.setTransform(matrix)
    const contour = new Path2D(path)
    mask.strokeStyle='rgb('+layer+',0,0)'
    mask.lineWidth=42
    mask.stroke(contour)
    mask.fillStyle='rgb('+layer+',255,0)'
    mask.translate(0,-16)
    mask.fill(contour)
  })
  const depth=mask.getImageData(0,0,1200,1300).data
  let seed=143,index=0,count=0
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  let xyz=new Float32Array(3*262144),rgb=new Uint8Array(xyz.length)
  // Extend the petal's smaller text rows past both ends of the bright phrase.
  const highlights = surfaces.filter(row => row.shade === 'red' && row.id)
  for (const {group, c, size, layer} of highlights) {
    const rows = Math.ceil(size / 11)
    for (let j = -rows; j <= rows; j++) {
      const t = j / rows
      const curve = c.map((v,k) => {
        if (k % 2) return v + t * size * (k === 3 || k === 5 ? .86 : .62)
        const extension = size * (.88 - .39*t*t + .21*Math.sin(j*2))
        return v + (k/3 - 1) * extension
      })
      surfaces.push({group, part:'face weave', c:curve, size:Math.min(12,size*.38),
        light:.34-.21*t*t, shade:'red', layer})
    }
  }
  const mapping=[]
  for(const {group,part,c,size,light,id,shade,layer} of surfaces) {
    const {samples,length}=measure(c)
    const words=id?1:Math.max(1,Math.round(length/(size*5.2)))
    const [color,gain,pitch]=style(part,shade,light,id)
    for(let j=0;j<words;j++) {
      const language=id??LANGUAGES_143[index++%LANGUAGES_143.length].id
      const {width,data}=sampler(language)
      const span=length/words
      const sx = id ? span/width : Math.min(span*.95/width, size/48)
      const sy=Math.min(size/64,sx*(id?1.3:1.55))
      const before=count
      let k=1
      for(let u=-5;u<width+6;u+=pitch/sx) {
        const distance=j*span+(span-width*sx)/2+u*sx
        while(k<64&&samples[k].length<distance) k++
        const p=samples[k-1],q=samples[k]
        const ds=q.length-p.length||1
        const tx=(q.x-p.x)/ds,ty=(q.y-p.y)/ds
        const x0=p.x+tx*(distance-p.length),y0=p.y+ty*(distance-p.length)
        for(let v=-55+random()*pitch/sy;v<58;v+=pitch/sy) {
          const alpha=data[((Math.floor(v+64)*(width+48)+Math.floor(u+24))*4)+3]
          if(!alpha||alpha<random()*255) continue
          const x=x0-(ty+(id&&size>30?.11:0))*v*sy+(random()-.5)*.18
          const y=y0+tx*v*sy+(random()-.5)*.18
          if(group==='stems' && x>554 && x<648 && y>816 && y<860) continue
          const pixel=(Math.floor(y)*1200+Math.floor(x))*4
          if(layer ? depth[pixel]>layer : depth[pixel+1]>0) continue
          if(count*3===xyz.length) {
            const positions=new Float32Array(xyz.length*2),colors=new Uint8Array(positions.length)
            positions.set(xyz); colors.set(rgb)
            xyz=positions; rgb=colors
          }
          const n=count++*3
          xyz[n]=x; xyz[n+1]=y; xyz[n+2]=layer
          const brightness=gain*(.79+random()*.3)
          for(let a=0;a<3;a++) rgb[n+a]=Math.min(255,color[a]*brightness)
        }
      }
      if(count>before) mapping.push({group,part,language,first:before,points:count-before})
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.BufferAttribute(xyz.slice(0,count*3),3))
  geometry.setAttribute('tint',new THREE.BufferAttribute(rgb.slice(0,count*3),3,true))
  return {geometry,mapping}
}

export function bouquetRenderer(canvas,geometry,mapping) {
  prepareMotion(geometry,mapping)
  const renderer=new THREE.WebGLRenderer({canvas,preserveDrawingBuffer:true})
  const scene=new THREE.Scene()
  const material=new THREE.ShaderMaterial({
    uniforms:{elapsed:{value:sequenceEnd},view:{value:new THREE.Vector4()},scale:{value:1}},
    transparent:true, blending:THREE.AdditiveBlending, depthWrite:false,
    vertexShader:assemblyShader,
    fragmentShader:`
      varying vec3 color;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        gl_FragColor=vec4(color,1.57*exp(-157.*r)+.073*exp(-13.*r));
      }`
  })
  const cloud=new THREE.Points(geometry,material)
  cloud.frustumCulled=false
  scene.add(cloud)
  const camera=new THREE.Camera()
  return {
    draw(width,height,rect=[0,0,1200,1300],seconds=sequenceEnd){
      material.uniforms.elapsed.value=seconds
      if(canvas.width!==width || canvas.height!==height) renderer.setSize(width,height,false)
      material.uniforms.view.value.set(...rect)
      material.uniforms.scale.value=width/rect[2]
      renderer.render(scene,camera)
    },
    renderer,
    dispose(){geometry.dispose();material.dispose();renderer.dispose()}
  }
}
