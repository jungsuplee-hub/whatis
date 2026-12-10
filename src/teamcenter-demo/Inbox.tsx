import { useState } from 'react'
import { Button, Icon, TextProp, cx, fmtDate, fmtDateTime } from './ui'
import { CellList, DefaultCell, EmptyWorkarea } from './cells'
import { Location, SelCrumb, WorkHeader } from './Shell'
import { MainToolbar } from './Views'
import { PropColumns, SummaryHeader, WorkareaToolbar, XrtSection, XrtTabs } from './xrt'
import { useNav } from './nav'
import { ME, objStr, useStore, type Task } from './store'

const taskIcon = (t: Task) => t.type === 'SelectSignoffTask' ? 'typeTask48.svg' : t.type === 'PerformSignoffTask' ? 'typePerformSignoffTask48.svg' : 'typeDoTask48.svg'

export function Inbox() {
  const { s, set, get, toast } = useStore()
  const { route, nav } = useNav()
  const tab = route.q.t || 'My Tasks'
  const all = Object.values(s.tasks).sort((a, b) => b.created - a.created)
  const list = tab === 'My Tasks' ? all.filter(t => t.state === 'Started' && t.assignee === ME) : all.filter(t => t.state === 'Completed')
  const [sel, setSel] = useState<string | undefined>(route.q.task || list[0]?.uid)
  const t = sel ? s.tasks[sel] : undefined
  const job = t ? s.jobs[t.job] : undefined
  const tgt = t ? get(t.target) : undefined
  const [reviewers, setReviewers] = useState<string[]>([])
  const [decision, setDecision] = useState<'Approve' | 'Reject' | ''>('')
  const [comments, setComments] = useState('')
  const [tb, setTb] = useState('Overview')
  const complete = () => {
    if (!t || !job || !tgt) return
    const n = Date.now()
    set(st => {
      const tk = st.tasks[t.uid]; tk.state = 'Completed'; tk.decision = decision || 'Completed'; tk.comments = comments
      const jb = st.jobs[t.job]
      if (t.type === 'SelectSignoffTask') {
        const nu = 'TASK' + n.toString(36)
        st.tasks[nu] = { uid: nu, name: 'perform-signoffs', type: 'PerformSignoffTask', job: t.job, target: t.target, assignee: ME, created: n, state: 'Started', instructions: 'Review the targets and approve or reject the release.' }
        jb.tasks.push(nu); jb.history.push({ t: n, who: ME, what: `select-signoff-team completed — reviewers: ${(reviewers.length ? reviewers : [ME]).join(', ')}` })
      } else if (decision === 'Reject') {
        jb.state = 'Completed'; jb.history.push({ t: n, who: ME, what: 'perform-signoffs rejected' + (comments ? ': ' + comments : '') })
      } else {
        jb.state = 'Completed'; jb.history.push({ t: n, who: ME, what: 'perform-signoffs approved — status TCM Released applied' })
        jb.targets.forEach(u => { const o = st.objs[u]; if (o) { o.status = 'TCM Released'; o.released = n; o.modified = n } })
      }
      st.alerts.unshift({ uid: 'AL' + n, t: n, text: `${t.name} on ${objStr(tgt)} was completed.` })
    })
    toast(t.type === 'SelectSignoffTask' ? 'Reviewers were assigned. Task "perform-signoffs" is now in your inbox.' : decision === 'Reject' ? 'The release was rejected.' : `"${objStr(tgt)}" was released with status TCM Released.`)
    setReviewers([]); setDecision(''); setComments('')
    setSel(undefined)
  }
  return <Location title="Inbox" tabs={['My Tasks', 'Completed Tasks']} tab={tab} onTab={x => nav('inbox', { t: x })} workHeader={<WorkHeader left={<div className="aw-search-breadcrumb sw-row aw-layout-fit"><div className="aw-layout-breadCrumbs"><div className="aw-search-resultsCountArea"><span>{list.length ? `${list.length} results found for "${tab}"` : `No results found for "${tab}"`}</span></div></div></div>} crumb={t ? <SelCrumb text={t.name} /> : undefined} toolbar={<MainToolbar sel={tgt} />} />}>
    <div className="sw-row flex-auto aw-layout-flexibleWorkarea sw-hasPrimarySelection">
      <div className="sw-column aw-layout-primaryWorkareaLeft aw-layout-summaryList aw-layout-listSummaryList flex-auto"><div className="sw-row h-12 flex-auto sw-workarea-component">
        <div className="sw-column w-12 h-12 afx-alt-content-background sw-main aw-layout-primaryWorkarea sw-main" role="region" aria-label="List">
          <WorkareaToolbar left={[{ id: 'Awp0ModelObjListDisplayToggles', icon: 'cmdTileView', label: 'List', dropdown: true }, { id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }, { id: 'Awp0SelectAll', icon: 'cmdCheckmark', label: 'Select All' }, { id: 'Awp0SearchFilter', icon: 'cmdfilter', label: 'Filters' }]} />
          <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><div className="sw-column flex-auto aw-base-scrollPanel">
            {list.length ? <CellList items={list} keyOf={x => x.uid} selected={t ? [t.uid] : []} onSelect={k => setSel(k)} render={x => <DefaultCell title={x.name} sub={objStr(get(x.target))} props={[['Process', s.jobs[x.job]?.template || ''], [x.state === 'Started' ? 'Assigned' : 'Completed', fmtDate(x.created)]]} icon={taskIcon(x)} />} />
              : <EmptyWorkarea icon="graEmptyInbox128" title="No Tasks" hint="There are currently no tasks to display." />}
          </div></div>
        </div></div></div>
      <div className="aw-layout-splitter aw-splitter-showOnHover sw-aria-border" role="button" aria-label="Splitter" tabIndex={0}><div className="aw-layout-splitterLine" /></div>
      <div className="sw-column w-9 flex-auto"><div className="sw-row h-12 flex-auto sw-workarea-component">
        <div className="sw-row sw-secondary-workarea flex-auto align-self-stretch aw-layout-sublocationContent afx-medium-background sw-main" role="region" aria-label="Details"><div className="sw-full-screen-off"><div className="aw-xrt-summaryXrt aw-base-scrollPanel flex-auto">
          {!t || !job ? <EmptyWorkarea icon="graEmptyInbox128" title="Select a task" hint="Select a task to see its details." /> : <>
            <SummaryHeader icon={taskIcon(t)} title={t.name} headerProps={[['Process', job.template], ['Assigned', fmtDate(t.created)], ['State', t.state]]} cmds={[{ id: 'Awp0OpenTarget', icon: 'cmdOpen', label: 'Open Target', onClick: () => nav('obj', { uid: t.target }) }, { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true }]} />
            <XrtTabs tabs={['Overview', 'Workflow', 'Audit Logs']} active={tb} onSelect={setTb} />
            <div className="aw-widgets-multiSelectContainer"><div className="aw-base-scrollPanel"><div className="sw-column aw-layout-wrap flex-shrink" style={{ display: 'flex' }}><div className="aw-xrt-nonColumnAndSection sw-column w-12">
              {tb === 'Overview' && <>
                <XrtSection title="Task"><PropColumns cols={[[['Name', t.name], ['Process', job.name], ['Template', job.template], ['Responsible Party', ME], 'break', ['Instructions', t.instructions || '']], [['State', t.state], ['Assigned Date', fmtDateTime(t.created)], ['Due Date', '']]]} /></XrtSection>
                <XrtSection title="Targets" count={job.targets.length}><CellList items={job.targets.map(get).filter(Boolean) as NonNullable<ReturnType<typeof get>>[]} keyOf={o => o.uid} render={o => <DefaultCell o={o} />} onOpen={u => nav('obj', { uid: u })} /></XrtSection>
                {t.state === 'Started' && t.type === 'SelectSignoffTask' && <XrtSection title="Signoff Team" cmds={[{ id: 'Epm0AddReviewer', icon: 'cmdAdd', label: 'Add', onClick: () => setReviewers(r => r.includes(ME) ? r : [...r, ME]) }]}>
                  {reviewers.length ? <CellList items={reviewers} keyOf={r => r} render={r => <DefaultCell title={r} sub="Reviewer · dba / DBA" icon="typeTask48.svg" />} /> : <div className="aw-xrt-objectsetEmpty"><div className="aw-emptyWorkarea"><div className="aw-emptyWorkarea-hint">No reviewers assigned. Use Add to assign the signoff team.</div></div></div>}
                  <div className="aw-panel-footer sw-row flex-wrap" style={{ marginTop: 8 }}><Button disabled={!reviewers.length} onClick={complete}>Submit</Button></div>
                </XrtSection>}
                {t.state === 'Started' && t.type !== 'SelectSignoffTask' && <XrtSection title="Perform Signoff">
                  <div className="sw-radio-group sw-row" role="radiogroup" style={{ gap: 18, margin: '6px 0' }}>{(['Approve', 'Reject'] as const).map(d => <label key={d} className="sw-radio"><input type="radio" className="sw-property-val" checked={decision === d} onChange={() => setDecision(d)} /><span className="radio-label">{d}</span></label>)}</div>
                  <TextProp name="Comments" area value={comments} onChange={setComments} />
                  <div className="aw-panel-footer sw-row flex-wrap" style={{ marginTop: 8 }}><Button disabled={!decision} onClick={complete}>Sign Off</Button></div>
                </XrtSection>}
              </>}
              {tb === 'Workflow' && <XrtSection title="Process Diagram"><svg viewBox="0 0 760 160" style={{ width: '100%', background: '#fff' }}>
                {['Start', 'select-signoff-team', 'perform-signoffs', 'add-status', 'Finish'].map((n, i) => { const done = n === 'Start' || job.tasks.some(u => s.tasks[u]?.name === n && s.tasks[u]?.state === 'Completed') || (job.state === 'Completed' && n !== 'Start'); const cur = job.tasks.some(u => s.tasks[u]?.name === n && s.tasks[u]?.state === 'Started')
                  return <g key={n}>{i > 0 && <line x1={i * 150 - 40} y1="80" x2={i * 150 + 10} y2="80" stroke="#5b6577" />}{i === 0 || i === 4 ? <circle cx={i * 150 + 40} cy="80" r="22" fill={i === 0 ? '#3fa535' : job.state === 'Completed' ? '#dc0000' : '#c9ced6'} /> : <rect x={i * 150 + 10} y="55" width="110" height="50" rx="4" fill={cur ? '#fff6d9' : done ? '#e6f4ea' : '#f4f6f8'} stroke={cur ? '#e9b40c' : done ? '#3fa535' : '#9aa5b1'} />}
                    <text x={i * 150 + (i === 0 || i === 4 ? 40 : 65)} y={i === 0 || i === 4 ? 122 : 84} textAnchor="middle" fontSize="11">{n}</text></g> })}
              </svg></XrtSection>}
              {tb === 'Audit Logs' && <XrtSection title="Workflow Logs">{job.history.map((h, i) => <div key={i} className={cx('sw-row')} style={{ fontSize: 12, padding: '3px 0', gap: 12 }}><span style={{ width: 130 }}>{fmtDateTime(h.t)}</span><span style={{ width: 140 }}>{h.who}</span><span>{h.what}</span></div>)}</XrtSection>}
            </div></div></div></div>
          </>}
        </div></div></div>
      </div></div>
    </div>
  </Location>
}
export { Icon }
