import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, ClipboardList, ChevronRight, Copy, Check, Menu, Printer, Search, X, AlertTriangle, Lightbulb, FileText, Clock } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Block, HandoverReport, Topic } from './handover-types'
import './polarion-handover.css'

// 현장 인수인계 페이지 공통 화면 (Polarion·Teamcenter 실무 인수인계가 같이 사용)

export type HandoverConfig = {
  brand: string
  brandSub: string
  kicker: string
  searchId: string
  searchPlaceholder: string
  backLabel: string
  coverEyebrow: string
  coverTitle: [string, string]
  coverLead: string
  coverDiagram?: ReactNode
  homeExtra?: ReactNode
  topicExtra?: (id: string) => ReactNode
  searchExtra?: (query: string) => ReactNode
  pageClass?: string
  topicPath?: string
  period: string
  firstId: string
  startHere: { label: string; title: string; desc: string; ids: string[] }[]
  homeNote: string
  groups: readonly string[]
  topics: Topic[]
  report?: HandoverReport
}

const textOf = (t: Topic) => [t.title, t.summary, t.when, t.group, ...t.source, JSON.stringify(t.guide), ...t.blocks.map(b => JSON.stringify(b))].join(' ').toLowerCase()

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
  if (b.type === 'table') return <div className="ph-table"><table><thead><tr>{b.head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={b.head[j]}>{c}</td>)}</tr>)}</tbody></table></div>
  return <ol className="ph-steps">{b.items.map((s, i) => <li key={i}><span className="ph-step-no">{String(i + 1).padStart(2, '0')}</span><div><strong>{s.title}</strong>{s.body && <p>{s.body}</p>}{s.code && <CodeBlock code={s.code} />}</div></li>)}</ol>
}

function RelatedTopics({ ids, config }: { ids?: string[]; config: HandoverConfig }) {
  if (!ids?.length || !config.topicPath) return null
  return <nav className="ph-related" aria-label="관련 절차">
    <strong>관련 절차</strong>
    {ids.map(id => {
      const topic = config.topics.find(t => t.id === id)
      return topic && <a key={id} href={config.topicPath + id}>{topic.title}<ArrowRight size={13} /></a>
    })}
  </nav>
}

function Procedure({ topic, config, standalone = false }: { topic: Topic; config: HandoverConfig; standalone?: boolean }) {
  const guide = topic.guide
  return <section className="ph-detail" id={'procedure-' + topic.id}>
    <div className="ph-detail-label">{standalone ? topic.group : '상세 절차'}</div>
    <h2>{guide.title}</h2>
    <p className="ph-observation"><strong>원문 기록</strong>{guide.record}</p>
    <h3>점검 순서</h3>
    <BlockView b={{ type: 'steps', items: guide.steps }} />
    {guide.example && <>
      <p className="ph-example-note">조회 예시입니다. 변수와 경로는 대상 환경에 맞추고 출력에 포함된 내부 정보는 보호하세요.</p>
      <BlockView b={guide.example} />
    </>}
    <div className="ph-evidence"><strong>OneNote 변환 PDF</strong>{guide.refs.map(r => <span key={r}>{r}</span>)}</div>
    {standalone && <a className="ph-detail-link" href={config.topicPath + topic.id}>{topic.title} 본문 보기 <ArrowRight size={14} /></a>}
  </section>
}

function Procedures({ config, onHome }: { config: HandoverConfig; onHome: () => void }) {
  const [group, setGroup] = useState('')
  const [query, setQuery] = useState('')
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const visible = config.topics.filter(t => (!group || group === t.group)
    && words.every(w => [t.title, t.group, JSON.stringify(t.guide)].join(' ').toLowerCase().includes(w)))
  return <article className="ph-paper ph-procedures">
    <div className="ph-crumb"><button type="button" onClick={onHome}>인수인계 홈</button><ChevronRight size={13} />상세 절차</div>
    <span className="ph-kicker">{config.kicker}</span>
    <h1>업무별 상세 절차</h1>
    <p className="ph-lead">원문에 남은 사례와 이를 바탕으로 정리한 점검 순서를 함께 읽을 수 있습니다. 합본은 PDF 뷰어의 첫 장부터, 세 자리 번호는 해당 개별 파일의 첫 장부터 쪽수를 셉니다.</p>
    <div className="ph-detail-tools">
      <select value={group} onChange={e => setGroup(e.target.value)} aria-label="업무 영역">
        <option value="">모든 업무 영역</option>
        {config.groups.map(g => <option key={g}>{g}</option>)}
      </select>
      <input type="search" placeholder="오류 문구, 속성명, 파일명 검색" aria-label="상세 절차 검색" value={query} onChange={e => setQuery(e.target.value)} />
      <button type="button" onClick={() => { setGroup(''); setQuery('') }}>초기화</button>
    </div>
    <div className="ph-detail-count" role="status">{visible.length}개 절차{group && ' · ' + group}{query && ' · ' + query}</div>
    {visible.length === 0 ? <p>검색 결과가 없습니다. 영역이나 검색어를 바꿔 보세요.</p> :
      <details className="ph-detail-index"><summary>절차 목록에서 바로 이동</summary>
        {visible.map(t => <button key={t.id} type="button"
          onClick={() => document.getElementById('procedure-' + t.id)?.scrollIntoView()}>{t.guide.title}</button>)}
      </details>}
    {visible.map(t => <Procedure key={t.id} topic={t} config={config} standalone />)}
  </article>
}

function ReportView({ report, config, onHome }: { report: HandoverReport; config: HandoverConfig; onHome: () => void }) {
  const jump = (no: string) => document.getElementById('ph-report-' + no)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return <article className="ph-paper ph-report">
    <div className="ph-crumb"><button type="button" onClick={onHome}>인수인계 홈</button><ChevronRight size={13} />인수인계서</div>
    <span className="ph-kicker">{report.kicker}</span>
    <h1>{report.title}</h1>
    <p className="ph-lead">{report.lead}</p>
    <a className="ph-report-download" href={`https://jungsuplee-hub.github.io/whatis/docs/${report.pdfFile}`} download target="_blank" rel="noreferrer"><FileText size={16} />제출용 PDF 다운로드</a>
    <dl className="ph-report-meta">{report.meta.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <nav className="ph-report-toc" aria-label="인수인계서 항목">{report.sections.map(s => <button type="button" key={s.no} onClick={() => jump(s.no)}><span>{s.no}</span>{s.title}</button>)}</nav>
    {report.sections.map(s => <section className="ph-report-sec" id={'ph-report-' + s.no} key={s.no}>
      <h2><span>{s.no}</span>{s.title}</h2>
      <ul className="ph-report-asks">{s.asks.map(a => <li key={a}>{a}</li>)}</ul>
      <div className="ph-body">{s.blocks.map((b, i) => <BlockView key={i} b={b} />)}</div>
      <div className="ph-evidence"><strong>OneNote 변환 PDF</strong>{s.evidence.map(r => <span key={r}>{r}</span>)}</div>
      <RelatedTopics ids={s.related} config={config} />
    </section>)}
    {report.blanks.length > 0 && <div className="ph-report-blanks"><AlertTriangle size={17} /><div><strong>제출 전 확인 사항</strong><p>자료만으로 현행 값을 확정하기 어려운 항목입니다. 최신 대장과 대조해 기입합니다.</p><ul>{report.blanks.map(b => <li key={b}>{b}</li>)}</ul></div></div>}
    <div className="ph-pager"><button type="button" onClick={onHome}><ArrowLeft size={16} /><span><small>돌아가기</small>인수인계 홈</span></button><span /></div>
  </article>
}

export type HandoverNavItem = { label: string; icon: LucideIcon; onClick: () => void }

export default function SiteHandover({ config, id, onNavigate, onBack, navItems = [] }: { config: HandoverConfig; id?: string; onNavigate: (id?: string) => void; onBack?: () => void; navItems?: HandoverNavItem[] }) {
  const { topics, groups } = config
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState(false)
  const side = useRef<HTMLElement>(null)
  useEffect(() => {
    const list = side.current
    if (!list) return
    const current = list.querySelector<HTMLElement>('[aria-current="page"]')
    if (!current) { list.scrollTop = 0; return }
    const offset = current.getBoundingClientRect().top - list.getBoundingClientRect().top
    if (offset < 0 || offset + current.offsetHeight > list.clientHeight) {
      list.scrollTop += offset - list.clientHeight / 2
    }
  }, [id, menu])
  useEffect(() => { setQ(''); setMenu(false); window.scrollTo({ top: 0 }) }, [id])
  const isProcedures = id === 'procedures'
  const isReport = id === 'report' && !!config.report
  const doc = topics.find(t => t.id === id)
  const index = doc ? topics.indexOf(doc) : -1
  const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = useMemo(() => tokens.length ? topics.filter(t => tokens.every(k => textOf(t).includes(k))) : [], [q, topics])
  const go = (next?: string) => { setQ(''); setMenu(false); onNavigate(next) }
  return <section className={config.pageClass ? "ph-page " + config.pageClass : "ph-page"}>
    <div className="ph-top">
      <button type="button" className="ph-brand" onClick={() => go()}><BookOpen size={20} /><span><strong>{config.brand}</strong><small>{config.brandSub}</small></span></button>
      <div className="ph-actions">
        <nav className="ph-product-nav" aria-label={config.brand + " 이동 메뉴"}>
          <button type="button" className="active" aria-current="page" onClick={() => go()}><BookOpen size={15} />L사 실무 인수인계</button>
          {navItems.map(({ label, icon: Icon, onClick }) => <button type="button" key={label} onClick={onClick}><Icon size={15} />{label}</button>)}
        </nav>
        {onBack && <button type="button" onClick={onBack}><ArrowLeft size={15} />{config.backLabel}</button>}
        <button type="button" onClick={() => window.print()} aria-label="인쇄"><Printer size={15} />인쇄</button>
      </div>
    </div>
    <div className="ph-search"><Search size={18} /><input id={config.searchId} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (!e.nativeEvent.isComposing && e.key === 'Enter' && results[0]) go(results[0].id); if (e.key === 'Escape') setQ('') }} placeholder={config.searchPlaceholder} aria-label="인수인계 자료 검색" />{q && <button type="button" onClick={() => setQ('')} aria-label="검색어 지우기"><X size={16} /></button>}</div>
    <button type="button" className="ph-mobile" aria-expanded={menu} onClick={() => setMenu(v => !v)}><Menu size={17} />목차 {menu ? '닫기' : '열기'}</button>
    <div className="ph-layout">
      <aside ref={side} className={'ph-side' + (menu ? ' open' : '')} aria-label="인수인계 목차">
        <button type="button" className={!doc && !isProcedures && !isReport && !q ? 'active' : ''} onClick={() => go()}>처음 화면</button>
        <button type="button" className={'ph-side-report' + (isProcedures && !q ? ' active' : '')} aria-current={isProcedures && !q ? 'page' : undefined} onClick={() => go('procedures')}><BookOpen size={14} />업무별 상세 절차 ({topics.length})</button>
        {config.report && <button type="button" className={'ph-side-report' + (isReport && !q ? ' active' : '')} aria-current={isReport && !q ? 'page' : undefined} onClick={() => go('report')}><ClipboardList size={14} />인수인계서 (5개 항목)</button>}
        {groups.map(g => <div key={g} className="ph-side-group"><h3>{g}</h3>{topics.filter(t => t.group === g).map(t => <button type="button" key={t.id} className={id === t.id && !q ? 'active' : ''} aria-current={id === t.id && !q ? 'page' : undefined} onClick={() => go(t.id)}>{t.title}</button>)}</div>)}
      </aside>
      <div className="ph-main">
        {q.trim() ? <article className="ph-paper">
          <span className="ph-kicker">SEARCH</span><h1>검색 결과</h1><p className="ph-lead">“{q}” · {results.length}개 주제</p>
          {results.map(t => <button type="button" className="ph-row" key={t.id} onClick={() => go(t.id)}><div><small>{t.group}</small><strong>{t.title}</strong><p>{t.summary}</p><small>상세 절차 · {t.guide.title}</small></div><ChevronRight size={17} /></button>)}
          {!results.length && <p className="ph-p">일치하는 실무 주제가 없습니다.</p>}
          {config.searchExtra?.(q)}
        </article> : isProcedures ? <Procedures config={config} onHome={() => go()} /> : isReport && config.report ? <ReportView config={config} report={config.report} onHome={() => go()} /> : doc ? <article className="ph-paper" key={doc.id}>
          <div className="ph-crumb"><button type="button" onClick={() => go()}>인수인계 홈</button><ChevronRight size={13} />{doc.group}</div>
          <span className="ph-kicker">{config.kicker} · {String(index + 1).padStart(2, '0')}</span>
          <h1>{doc.title}</h1>
          <p className="ph-lead">{doc.summary}</p>
          <div className="ph-when"><Clock size={15} /><span>이럴 때 봅니다</span>{doc.when}</div>
          <button type="button" className="ph-detail-jump" onClick={() => document.getElementById('procedure-' + doc.id)?.scrollIntoView()}>
            <BookOpen size={15} />상세 절차 · {doc.guide.title}<ChevronRight size={15} />
          </button>
          <div className="ph-body">{doc.blocks.map((b, i) => <BlockView key={i} b={b} />)}</div>
          <Procedure topic={doc} config={config} />
          {config.topicExtra?.(doc.id)}
          <RelatedTopics ids={doc.related} config={config} />
          <div className="ph-source"><FileText size={15} /><div><strong>출처</strong>{doc.source.map(s => <p key={s}>{s}</p>)}</div></div>
          <div className="ph-pager">
            {index > 0 ? <button type="button" onClick={() => go(topics[index - 1].id)}><ArrowLeft size={16} /><span><small>이전</small>{topics[index - 1].title}</span></button> : <span />}
            {index < topics.length - 1 ? <button type="button" onClick={() => go(topics[index + 1].id)}><span><small>다음</small>{topics[index + 1].title}</span><ArrowRight size={16} /></button> : <button type="button" onClick={() => go()}><span><small>끝</small>인수인계 홈</span><ArrowRight size={16} /></button>}
          </div>
        </article> : <div className="ph-home">
          <header className="ph-cover">
            <span>{config.coverEyebrow}</span>
            <h1>{config.coverTitle[0]}<br />{config.coverTitle[1]}</h1>
            <p>{config.coverLead}</p>
            <div className="ph-stats"><div><strong>{topics.length}</strong><small>주제</small></div><div><strong>{groups.length}</strong><small>영역</small></div><div><strong>{config.period}</strong><small>기록 기간</small></div></div>
            <div className="ph-cover-cta">
              <button type="button" onClick={() => go('procedures')}>상세 절차 {topics.length}개 읽기 <ArrowRight size={16} /></button>
              <button type="button" onClick={() => go(config.firstId)}>첫 주제부터 읽기</button>
            </div>
            {config.coverDiagram}
          </header>
          {config.homeExtra}
          {config.report && <button type="button" className="ph-report-card" onClick={() => go('report')}><ClipboardList size={22} /><div><span>HANDOVER REPORT</span><strong>인수인계서 — 제출 양식 5개 항목</strong><p>{config.report.sections.map(s => s.title).join(' · ')}</p></div><ArrowRight size={18} /></button>}
          <div className="ph-start">{config.startHere.map(c => <div key={c.label}><span>{c.label}</span><h2>{c.title}</h2><p>{c.desc}</p>{c.ids.map(x => { const t = topics.find(y => y.id === x)!; return <button type="button" key={x} onClick={() => go(x)}>{t.title}<ArrowRight size={14} /></button> })}</div>)}</div>
          <h2 className="ph-h2">전체 목차</h2>
          {groups.map(g => <section className="ph-chapter" key={g}><h3>{g}</h3>{topics.filter(t => t.group === g).map(t => <button type="button" className="ph-row" key={t.id} onClick={() => go(t.id)}><div><strong>{t.title}</strong><p>{t.summary}</p></div><ChevronRight size={17} /></button>)}</section>)}
          <div className="ph-note ph-note-warn ph-home-note"><AlertTriangle size={17} /><p>{config.homeNote}</p></div>
        </div>}
      </div>
    </div>
  </section>
}
