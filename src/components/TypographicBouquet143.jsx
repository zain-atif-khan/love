import { useEffect, useRef } from 'react'
import { createBouquet, bouquetRenderer } from '../scene/createBouquet'
import { sequenceEnd } from '../scene/bouquetMotion'
import { decode } from '../scene/decodeBouquet'
import pointsUrl from '../scene/bouquet143.points?url'

export function TypographicBouquet143({ scrollContainerRef }) {
  const sectionRef = useRef(null)
  const canvasRef = useRef(null)
  const skipRef = useRef(null)
  const bridgeMsgRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    let view, visible = false, loading = false
    const controller = new AbortController()
    async function load() {
      loading = true
      let geometry, mapping
      try {
        const response = await fetch(pointsUrl, {signal: controller.signal})
        if (!response.ok) throw new Error('Bouquet data unavailable')
        geometry = decode(await response.arrayBuffer())
      } catch {
        if (controller.signal.aborted) return
        const sampled = createBouquet()
        geometry = sampled.geometry
        mapping = sampled.mapping
      }
      loading = false
      if (!visible || controller.signal.aborted) {
        geometry.dispose()
        return
      }
      view = bouquetRenderer(canvas, geometry, mapping)
      refresh()
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const root = scrollContainerRef?.current
    const section = sectionRef.current
    const skipBtn = skipRef.current
    const bridgeMsg = bridgeMsgRef.current
    let elapsed = 0, previous, frame, width, pinned = false, completed = false, overflow = ''
    let bridgeTimer = 0
    function showBridgeMessage() {
      if (!bridgeMsg) return
      bridgeMsg.style.opacity = '1'
      clearTimeout(bridgeTimer)
      bridgeTimer = setTimeout(() => {
        if (bridgeMsg) bridgeMsg.style.opacity = '0'
      }, 2400)
    }
    function releasePin() {
      if (!pinned) return
      pinned = false
      if (root) root.style.overflowY = overflow
      if (skipBtn) skipBtn.hidden = true
    }
    function skipToEnd() {
      elapsed = sequenceEnd
      completed = true
      releasePin()
      if (view && width) view.draw(width, Math.round(width * 13 / 12), undefined, elapsed)
      showBridgeMessage()
    }
    function tick(now) {
      if (previous !== undefined) elapsed += Math.min(now - previous, 100) / 1000
      if (reduced.matches) elapsed = sequenceEnd
      previous = now
      view.draw(width, Math.round(width * 13 / 12), undefined, elapsed)
      if (elapsed < sequenceEnd) {
        frame = requestAnimationFrame(tick)
      } else {
        completed = true
        releasePin()
        showBridgeMessage()
      }
    }
    function refresh() {
      cancelAnimationFrame(frame)
      previous = undefined
      if (!visible || document.hidden || !canvas.clientWidth) return
      if (!view) {
        if (!loading) load()
        return
      }
      width = Math.min(2400, Math.max(1200, Math.round(canvas.clientWidth * devicePixelRatio)))
      frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .55
      if (visible && !completed && !pinned && !reduced.matches && root && section) {
        pinned = true
        overflow = root.style.overflowY
        root.style.overflowY = 'hidden'
        root.scrollTop = section.offsetTop
        if (skipBtn) skipBtn.hidden = false
      }
      refresh()
      if (!entry.isIntersecting && view) {
        view.dispose()
        view = undefined
      }
    }, { root: scrollContainerRef.current, threshold: [0, .55] })
    skipBtn?.addEventListener('click', skipToEnd)
    observer.observe(canvas)
    const resize = new ResizeObserver(refresh)
    resize.observe(canvas)
    document.addEventListener('visibilitychange', refresh)
    canvas.addEventListener('webglcontextrestored', refresh)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(bridgeTimer)
      releasePin()
      skipBtn?.removeEventListener('click', skipToEnd)
      controller.abort()
      observer.disconnect()
      resize.disconnect()
      document.removeEventListener('visibilitychange', refresh)
      canvas.removeEventListener('webglcontextrestored', refresh)
      view?.dispose()
    }
  }, [scrollContainerRef])

  return (
    <section ref={sectionRef} data-section="bouquet-143" className="relative w-full bg-black select-none" style={{height:'145vh'}}>
      <div className="sticky top-0 grid h-dvh place-items-center bg-black">
        <canvas ref={canvasRef} role="img"
          aria-label="Five roses made from words of love. 143 languages. One feeling. Only you."
          style={{width:'min(100%, 92.3077dvh)', aspectRatio:'12 / 13', height:'auto'}} />
        <p
          ref={bridgeMsgRef}
          className="pointer-events-none absolute inset-x-0 bottom-[5%] z-20 px-6 text-center text-lg sm:text-xl md:text-2xl italic transition-opacity duration-1000"
          style={{
            opacity: 0,
            color: '#f498b0',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            textShadow: '0 0 22px rgba(244, 152, 176, 0.45)',
          }}
        >
          143 ways to say it... and one question left to ask.
        </p>
        <button ref={skipRef} hidden type="button"
          className="absolute bottom-[3%] right-[3%] z-30 cursor-pointer text-white/55 hover:text-white text-xs tracking-widest p-3">
          Skip
        </button>
      </div>
    </section>
  )
}


