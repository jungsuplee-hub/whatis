import { useCallback, useEffect, useRef, useState } from 'react'
import { base, clock, mins, VIDEOS, type VideoFull } from './videos'
import { get, update } from './store'

const RATES = [1, 1.25, 1.5, 2]

export function VideoLesson({ id, heading = '영상 강의' }: { id: string; heading?: string }) {
  const info = VIDEOS[id]
  const v = useRef<HTMLVideoElement>(null)
  const box = useRef<HTMLElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const saved = useRef(0)
  const [on, setOn] = useState(false)
  const [rate, setRate] = useState(1)
  const [now, setNow] = useState(0)
  const [full, setFull] = useState<VideoFull | null>(null)
  const [resume] = useState(() => get().at[id] || 0)

  const play = useCallback((at?: number) => {
    const el = v.current
    if (!el) return
    setOn(true)
    // 아이폰은 누른 그 순간에 재생을 시작해야 소리를 허락한다. 자리는 길이를 안 다음에 옮긴다
    const jump = () => { if (at !== undefined) el.currentTime = at + .05 }
    if (el.readyState) jump()
    else if (at !== undefined) el.addEventListener('loadedmetadata', jump, { once: true })
    void el.play().catch(() => undefined)
  }, [])

  useEffect(() => {
    const f = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; at: number }>).detail
      if (d.id !== id) return
      play(d.at)
      box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    window.addEventListener('whatis:seek', f)
    return () => window.removeEventListener('whatis:seek', f)
  }, [id, play])

  if (!info) return null
  let cur = 0
  info.ch.forEach((c, i) => { if (c.at <= now + .1) cur = i })

  const tick = () => {
    const el = v.current
    if (!el) return
    const t = el.currentTime
    setNow(t)
    if (Math.abs(t - saved.current) > 4) {
      saved.current = t
      const end = t > info.len - 12
      update(s => ({ at: { ...s.at, [id]: end ? 0 : Math.round(t) }, seen: end ? { ...s.seen, [id]: 1 } : s.seen }))
    }
  }
  const openText = () => { if (!full) fetch(`${base}${id}.json`).then(r => r.json()).then(setFull).catch(() => undefined) }

  return (
    <section className="lx-video" ref={box} id="video" aria-label={heading}>
      <div className="lx-vhead">
        <h2>{heading} <small>{mins(info.len)}, {info.ch.length}개 장</small></h2>
        {!on && resume > 20 && <button type="button" className="lx-resume" onClick={() => play(resume)}>보던 곳부터 ({clock(resume)})</button>}
        <div className="lx-rates" role="group" aria-label="재생 속도">
          {RATES.map(r => <button key={r} type="button" aria-pressed={rate === r} onClick={() => { setRate(r); if (v.current) { v.current.defaultPlaybackRate = r; v.current.playbackRate = r } }}>{r}배</button>)}
        </div>
      </div>
      <div className="lx-vbody">
        <div className="lx-player">
          <video ref={v} playsInline controls={on} preload="none" poster={`${base}${id}.webp`} src={`${base}${id}.mp4`} onPlay={() => setOn(true)} onTimeUpdate={tick} />
          {!on && <button type="button" className="lx-play" aria-label={`${info.title} 영상 재생`} onClick={() => play()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg></button>}
        </div>
        <ol className="lx-chapters" ref={list}>
          {info.ch.map((c, i) => <li key={c.t}><button type="button" aria-current={on && i === cur ? 'true' : undefined} onClick={() => play(c.at)}><span>{clock(c.at)}</span>{c.t}</button></li>)}
        </ol>
      </div>
      <details className="lx-script" onToggle={e => { if (e.currentTarget.open) openText() }}>
        <summary>대본 읽기</summary>
        <p className="tip">문장을 누르면 그 장면으로 가요.</p>
        {full ? full.ch.map(c => (
          <div key={c.t}>
            <h3>{c.t}</h3>
            <p>{c.L.map(([t, s], i) => {
              const next = c.L[i + 1]?.[0] ?? Infinity
              return <button key={t} type="button" className={on && now >= t && now < next && info.ch[cur]?.t === c.t ? 'on' : ''} onClick={() => { play(t); box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{s} </button>
            })}</p>
          </div>
        )) : <p className="tip">불러오는 중이에요.</p>}
      </details>
    </section>
  )
}
