import { useEffect, useRef, useState } from 'react'
import { base, clock, seekTo, VIDEOS } from './videos'

const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** 글 속의 움직이는 그림. 화면에 들어오면 돌고, 나가면 멈춘다 */
export function Fig({ of }: { of: string }) {
  const [id, name] = of.split('/')
  const c = VIDEOS[id]?.clips?.[name]
  const v = useRef<HTMLVideoElement>(null)
  const [run, setRun] = useState(false)
  const [now, setNow] = useState(0)
  const hold = useRef(still())
  useEffect(() => {
    const el = v.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !hold.current) void el.play().catch(() => undefined)
      else el.pause()
    }, { threshold: .45 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  if (!c) return null
  let cap = ''
  c.L.forEach(([t, s]) => { if (t <= now + .15 || !cap) cap = s })
  const src = `${base}clip/${id}-${name}`
  return (
    <figure className="lx-fig">
      <video ref={v} muted loop playsInline preload="none" poster={src + '.webp'} src={src + '.mp4'} aria-label={c.t + '. ' + c.L.map(x => x[1]).join(' ')} onPlay={() => setRun(true)} onPause={() => setRun(false)} onTimeUpdate={e => setNow(e.currentTarget.currentTime)} />
      <figcaption>
        <p>{cap}</p>
        <div>
          <button type="button" onClick={() => { const el = v.current; if (!el) return; hold.current = !el.paused; if (el.paused) void el.play().catch(() => undefined); else el.pause() }}>{run ? '멈추기' : '움직이기'}</button>
          <button type="button" onClick={() => seekTo(id, c.at)}>소리와 함께 ({clock(c.at)})</button>
        </div>
      </figcaption>
    </figure>
  )
}
