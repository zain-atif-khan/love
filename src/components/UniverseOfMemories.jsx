import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MEMORIES_CONFIG, UNIVERSE_CONFIG } from '../config/memoriesConfig'
import { memorySpace, ease } from '../scene/memorySpace'
import { composition, constellation, lettering, photoFrame, preparePhoto, spark, textFrame } from '../scene/memoryFrames'

gsap.registerPlugin(ScrollTrigger)

// Timeline units are viewport heights, including a 1.9-height reading hold at each stop.
const intro = 3
const leg = 4.8
const finale = 5

export function UniverseOfMemories({scrollContainerRef, memories=MEMORIES_CONFIG, isMobile}) {
  const section=useRef(null)
  const sky=useRef(null)
  const foreground=useRef(null)
  const finish=intro+leg*memories.length
  const duration=finish+finale

  useEffect(()=>{
    const root=scrollContainerRef.current || section.current.parentElement
    const host=section.current
    const canvas=foreground.current
    const ctx=canvas.getContext('2d')
    const heart=constellation()
    let scene, trigger, active=false, disposed=false
    let w,h,dpr,layouts,opening,closing
    const frames=memories.map(()=>({}))
    const images=memories.map(()=>new Image())

    function preload(i) {
      if(!images[i] || images[i].src) return
      const image=images[i]
      image.decoding='async'
      image.onload=()=>{
        if(disposed) return
        frames[i].photo=preparePhoto(image,layouts[i],dpr)
        render()
      }
      image.src=memories[i].photo
    }

    function resize() {
      if(!scene||disposed) return
      w=canvas.clientWidth
      h=canvas.clientHeight
      if(!w||!h) return
      dpr=Math.min(window.devicePixelRatio||1,isMobile?1.5:2)
      canvas.width=Math.round(w*dpr)
      canvas.height=Math.round(h*dpr)
      ctx.setTransform(dpr,0,0,dpr,0,0)
      layouts=memories.map(m=>composition(m.layout,w,h))
      scene.resize(w,h,dpr,layouts)
      opening=lettering('intro',null,w,h,dpr)
      closing=lettering('closing',null,w,h,dpr)
      frames.forEach((f,i)=>{
        f.text=lettering(memories[i],layouts[i],w,h,dpr)
        if(images[i].naturalWidth) f.photo=preparePhoto(images[i],layouts[i],dpr)
      })
      render()
    }

    function render() {
      if(!active||!trigger||!scene||!opening||document.hidden) return
      const time=trigger.progress*duration
      window.__UNIVERSE_PROGRESS__=trigger.progress
      const end=time-finish
      const index=Math.max(0,Math.min(memories.length-1,Math.floor((time-intro)/leg)))
      const t=time-intro-index*leg
      const travel=ease(0,1.58,t)
      const form=ease(1.06,2.02,t)
      const depart=ease(4.08,4.76,t)
      const reading=form*(1-depart)
      preload(index)
      preload(index+1)
      if(index>0) preload(index-1)
      scene.draw((index+travel)/memories.length,ease(0,1.41,end),
        (1-.44*reading-.33*ease(.25,1.85,end))*(1-ease(4.56,5,end)))
      ctx.clearRect(0,0,w,h)
      const stars=memories.map((_,i)=>scene.project(i,w,h))
      if(end>=0) {
        heart(ctx,w,h,end,stars)
        textFrame(ctx,closing,ease(2.6,3.13,end),ease(4.35,5,end))
        return
      }
      if(time<intro) {
        textFrame(ctx,opening,ease(0,.72,time),ease(2.12,3,time))
      }
      stars.forEach((star,i)=>{
        if(!star||star.distance<1) return
        const selected=i===index
        const approach=selected?ease(0,.74,t):i===index-1?1-ease(0,.45,t):0
        const strength=selected?1-reading:1-.98*reading
        const alpha=ease(2.4,3.1,time)*strength*ease(1,3,star.distance)
        spark(ctx,star.x,star.y,1+Math.min(4,12/star.distance)+approach*3,alpha*(.42+.58*approach))
      })
      if(t>=0 && stars[index]) {
        const {photo,text}=frames[index]
        photoFrame(ctx,photo,stars[index],form,depart)
        textFrame(ctx,text,ease(1.83,2.18,t),ease(4.08,4.63,t))
      }
    }

    // Sticky positioning belongs to the existing inner scroll track. One trigger
    // owns all progress, with no autoplay loop or timers during reading holds.
    trigger=ScrollTrigger.create({
      trigger:host,scroller:root,start:()=>host.offsetTop,
      end:()=>host.offsetTop+host.offsetHeight-root.clientHeight,onUpdate:render,onRefresh:render
    })
    const observer=new IntersectionObserver(([entry])=>{
      active=entry.isIntersecting
      if(!active) return
      trigger.refresh()
      if(!scene) {
        scene=memorySpace(sky.current,memories.length)
        resize()
      }
      render()
    },{root})
    observer.observe(host)
    const preceding=new ResizeObserver(()=>trigger.refresh())
    if(host.previousElementSibling) preceding.observe(host.previousElementSibling)
    const sizes=new ResizeObserver(resize)
    sizes.observe(canvas)
    document.fonts.ready.then(()=>{if(!disposed)resize()})
    document.addEventListener('visibilitychange',render)
    return ()=>{
      disposed=true
      active=false
      observer.disconnect()
      preceding.disconnect()
      sizes.disconnect()
      document.removeEventListener('visibilitychange',render)
      trigger.kill()
      images.forEach(image=>{image.onload=null})
      scene?.dispose()
      delete window.__UNIVERSE_PROGRESS__
    }
  },[scrollContainerRef,memories,isMobile,duration,finish])

  return (
    <section ref={section} data-section="universe-of-memories"
      className="relative w-full bg-black select-none" style={{height:(duration+1)*100+'vh'}}>
      <div className="sticky top-0 w-full h-screen overflow-hidden bg-black pointer-events-none" aria-hidden="true">
        <canvas ref={sky} className="absolute inset-0 w-full h-full" />
        <canvas ref={foreground} className="absolute inset-0 w-full h-full" />
      </div>
      <div className="sr-only">
        <p>{UNIVERSE_CONFIG.openingLines.join(' ')}</p>
        {memories.map(m=><article key={m.id}><h2>{m.title}</h2><p>{m.date}</p><p>{m.alt}</p><p>{m.message}</p></article>)}
        <p>{UNIVERSE_CONFIG.closingLine}</p>
      </div>
    </section>
  )
}
