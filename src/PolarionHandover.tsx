import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Copy, Check, Menu, Printer, Search, X, AlertTriangle, Lightbulb, FileText, Clock } from 'lucide-react'
import { groups, topics } from './polarion-handover-data'
import type { Block, Topic } from './polarion-handover-data'
import './polarion-handover.css'

const textOf = (t: Topic) => [t.title, t.summary, t.when, t.group, ...t.source, ...t.blocks.map(b => JSON.stringify(b))].join(' ').toLowerCase()

function CodeBlock({ title, code }: { title?: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); window.setTimeout(() => setCopied(false), 1500) } catch { setCopied(false) }
  }
  return <div className="ph-code">
    <div><span>{title || '명령·설정'}</span><button type="button" onClick={copy} aria-label="코드 복사">{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? '복사됨' : '복사'}</button></div>
    <pre><code>{code}</code></pre>
  </div>
}

function BlockView({ b }: { b: Block }) {
  if (b.type === 'p') return <p className="ph-p">{b.text}</p>
  if (b.type === 'list') return <ul className="ph-list">{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
  if (b.type === 'code') return <CodeBlock title={b.title} code={b.code} />
  if (b.type === 'note') return <div className={'ph-note ph-note-' + b.tone}>{b.tone === 'warn' ? <AlertTriangle size={17} /> : <Lightbulb size={17} />}<p>{b.text}</p></div>
  if (b.type === 'table') return <div className="ph-table"><table><thead><tr>{b.head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
  return <ol className="ph-steps">{b.items.map((s, i) => <li key={i}><span className="ph-step-no">{String(i + 1).padStart(2, '0')}</span><div><strong>{s.title}</strong>{s.body && <p>{s.body}</p>}{s.code && <CodeBlock code={s.code} />}</div></li>)}</ol>
}

export default function PolarionHandover({ id, onNavigate, onOps }: { id?: string; onNavigate: (id?: string) => void; onOps: () => void }) {
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState(false)
  useEffect(() => { setQ(''); setMenu(false); window.scrollTo({ top: 0 }) }, [id])
  const doc = topics.find(t => t.id === id)
  const index = doc ? topics.indexOf(doc) : -1
  const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = useMemo(() => tokens.length ? topics.filter(t => tokens.every(k => textOf(t).includes(k))) : [], [q])
  const go = (next?: string) => { setQ(''); setMenu(false); onNavigate(next) }
  const startHere = [
    { label: 'FIRST DAY', title: '처음 인수받는 날', desc: '담당 업무 범위, 서버 구성, 설정 파일 위치부터 봅니다.', ids: ['role', 'env', 'paths'] },
    { label: 'EVERY DAY', title: '평소 운영', desc: '기동·종료 순서, 정기 작업, 로그와 진단 자료 수집.', ids: ['startstop', 'cron', 'logs'] },
    { label: 'WHEN IT BREAKS', title: '장애·업그레이드 때', desc: '2606에서 실제로 만난 오류와 SVN 권한 관련 사례.', ids: ['upgrade-2606-errors', 'svn-access-put', 'ts-index'] },
  ]
  return <section className="ph-page">
    <div className="ph-top">
      <button type="button" className="ph-brand" onClick={() => go()}><BookOpen size={20} /><span><strong>L사 POLARION</strong><small>실무 인수인계</small></span></button>
      <div className="ph-actions">
        <button type="button" onClick={onOps}><ArrowLeft size={15} />운영 핸드북</button>
        <button type="button" onClick={() => window.print()} aria-label="인쇄"><Printer size={15} />인쇄</button>
      </div>
    </div>
    <div className="ph-search"><Search size={18} /><input id="polarion-handover-search" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && results[0]) go(results[0].id); if (e.key === 'Escape') setQ('') }} placeholder="검색: reindex, crontab, access, sharedPG, 8887…" aria-label="인수인계 자료 검색" />{q && <button type="button" onClick={() => setQ('')} aria-label="검색어 지우기"><X size={16} /></button>}</div>
    <button type="button" className="ph-mobile" aria-expanded={menu} onClick={() => setMenu(v => !v)}><Menu size={17} />목차 {menu ? '닫기' : '열기'}</button>
    <div className="ph-layout">
      <aside className={'ph-side' + (menu ? ' open' : '')} aria-label="인수인계 목차">
        <button type="button" className={!doc && !q ? 'active' : ''} onClick={() => go()}>처음 화면</button>
        {groups.map(g => <div key={g} className="ph-side-group"><h3>{g}</h3>{topics.filter(t => t.group === g).map(t => <button type="button" key={t.id} className={id === t.id && !q ? 'active' : ''} aria-current={id === t.id && !q ? 'page' : undefined} onClick={() => go(t.id)}>{t.title}</button>)}</div>)}
      </aside>
      <div className="ph-main">
        {q.trim() ? <article className="ph-paper">
          <span className="ph-kicker">SEARCH</span><h1>검색 결과</h1><p className="ph-lead">“{q}” · {results.length}개 주제</p>
          {results.map(t => <button type="button" className="ph-row" key={t.id} onClick={() => go(t.id)}><div><small>{t.group}</small><strong>{t.title}</strong><p>{t.summary}</p></div><ChevronRight size={17} /></button>)}
          {!results.length && <p className="ph-p">맞는 주제가 없습니다. 다른 단어로 찾아보세요.</p>}
        </article> : doc ? <article className="ph-paper" key={doc.id}>
          <div className="ph-crumb"><button type="button" onClick={() => go()}>인수인계 홈</button><ChevronRight size={13} />{doc.group}</div>
          <span className="ph-kicker">L사 POLARION HANDOVER · {String(index + 1).padStart(2, '0')}</span>
          <h1>{doc.title}</h1>
          <p className="ph-lead">{doc.summary}</p>
          <div className="ph-when"><Clock size={15} /><span>이럴 때 봅니다</span>{doc.when}</div>
          <div className="ph-body">{doc.blocks.map((b, i) => <BlockView key={i} b={b} />)}</div>
          <div className="ph-source"><FileText size={15} /><div><strong>출처</strong>{doc.source.map(s => <p key={s}>{s}</p>)}</div></div>
          <div className="ph-pager">
            {index > 0 ? <button type="button" onClick={() => go(topics[index - 1].id)}><ArrowLeft size={16} /><span><small>이전</small>{topics[index - 1].title}</span></button> : <span />}
            {index < topics.length - 1 ? <button type="button" onClick={() => go(topics[index + 1].id)}><span><small>다음</small>{topics[index + 1].title}</span><ArrowRight size={16} /></button> : <button type="button" onClick={() => go()}><span><small>끝</small>인수인계 홈</span><ArrowRight size={16} /></button>}
          </div>
        </article> : <div className="ph-home">
          <header className="ph-cover">
            <span>L사 ALM · POLARION OPERATIONS HANDOVER</span>
            <h1>L사 Polarion<br />실무 인수인계</h1>
            <p>담당자 OneNote에 2년 넘게 쌓인 운영 기록 중 인수인계에 필요한 것만 골랐습니다. 서버 구성, 기동 순서, 정기 작업, 2606 업그레이드, 실제 장애 사례를 이 환경 기준으로 정리했습니다.</p>
            <div className="ph-stats"><div><strong>{topics.length}</strong><small>주제</small></div><div><strong>{groups.length}</strong><small>영역</small></div><div><strong>2024.05–2026.11</strong><small>기록 기간</small></div></div>
            <button type="button" onClick={() => go('role')}>첫 주제부터 읽기 <ArrowRight size={16} /></button>
          </header>
          <div className="ph-start">{startHere.map(c => <div key={c.label}><span>{c.label}</span><h2>{c.title}</h2><p>{c.desc}</p>{c.ids.map(x => { const t = topics.find(y => y.id === x)!; return <button type="button" key={x} onClick={() => go(x)}>{t.title}<ArrowRight size={14} /></button> })}</div>)}</div>
          <h2 className="ph-h2">전체 목차</h2>
          {groups.map(g => <section className="ph-chapter" key={g}><h3>{g}</h3>{topics.filter(t => t.group === g).map(t => <button type="button" className="ph-row" key={t.id} onClick={() => go(t.id)}><div><strong>{t.title}</strong><p>{t.summary}</p></div><ChevronRight size={17} /></button>)}</section>)}
          <div className="ph-note ph-note-warn ph-home-note"><AlertTriangle size={17} /><p>공개 페이지라 IP·호스트명·도메인·계정·비밀번호·담당자 이름은 넣지 않았습니다. 실제 값은 OneNote 원본과 고객 보안 대장에서 확인하세요. 일반적인 Polarion 운영 방법은 운영 핸드북에 있습니다.</p></div>
        </div>}
      </div>
    </div>
  </section>
}
