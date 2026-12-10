import { useState, type ReactNode } from 'react'
import { CmdBar, Icon, cx, fmtDate, type CmdDef } from './ui'
import { CellList, DefaultCell, EmptyWorkarea, ImageCell } from './cells'
import { Location } from './Shell'
import { useNav } from './nav'
import { ME, objStr, useStore, type TcObj } from './store'

export function Card({ id, title, cmds, children, full, onFull }: { id: string; title: string; cmds: CmdDef[]; children: ReactNode; full?: boolean; onFull?: () => void }) {
  return <div className={cx('aw-card', 'aw-card-id-' + id)} role="presentation" style={{ ['--card-grid-area' as string]: id, gridArea: full ? '1 / 1 / 3 / 4' : id }}>
    <div className={full ? 'sw-full-screen-on' : 'sw-full-screen-off'}>
      <details open className="sw-section aw-panelSection flex-shrink align-self-stretch afx-content-background sw-main aw-card-panel aw-base-scrollPanel flex-auto">
        <summary className="sw-column sw-panel-summary notCollapsible" role="button" tabIndex={-1} onClick={e => e.preventDefault()}>
          <div className="sw-row sw-sectionTitleContainer"><div className="sw-column sw-sectionTitle" title={title}>{title}</div>
            <div className="sw-column flex-auto align-right sw-panel-bar"><div className="aw-toolbar-layout aw-layout-workareaCommandbar aw-toolbar-horizontal"><div className="aw-commandBars aw-commandBar-horizontal"><div className="aw-commandBars" />
              <CmdBar className="aw-use-commandOverflow aw-second-barHorizontal" cmds={[{ id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: full ? 'Exit Full Screen' : 'Full Screen', hideTitle: true, anchor: true, onClick: onFull }, ...cmds]} />
            </div></div></div>
          </div>
        </summary>
        <div className="sw-section sw-section-content sw-column">{children}</div>
      </details>
    </div>
  </div>
}

function BarChart({ data }: { data: { label: string; v: number; color: string }[] }) {
  const max = Math.max(1, ...data.map(d => d.v)); const W = 400, H = 263, x0 = 50, y0 = 40, h = 150, bw = 42, step = (W - x0 - 20) / Math.max(1, data.length)
  return <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Chart" style={{ fontFamily: 'inherit' }}>
    <text x={W / 2} y={18} textAnchor="middle" fontSize="12" fill="#333">Type</text>
    <text transform={`translate(16 ${y0 + h / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fill="#666">Object Count</text>
    {data.map((d, i) => { const bh = Math.max(3, d.v / max * h); const x = x0 + i * step + step / 2 - bw / 2
      return <g key={d.label}><rect x={x} y={y0 + h - bh} width={bw} height={bh} fill={d.color} /><text x={x + bw / 2} y={y0 + h - bh - 6} textAnchor="middle" fontSize="11" fill="#000">{d.v}</text>
        <text x={x + bw / 2} y={y0 + h + 22} textAnchor="middle" fontSize="11" fill="#666">{d.label.length > 17 ? d.label.slice(0, 16) + '…' : d.label}</text></g> })}
    <circle cx={W / 2 - 22} cy={H - 20} r="5" fill="#ccc" /><text x={W / 2 - 12} y={H - 16} fontSize="12" fill="#333">Type</text>
  </svg>
}

function ReportTile({ title, total, data }: { title: string; total: number; data: { label: string; v: number; color: string }[] }) {
  return <li className="sw-aria-border aw-widgets-cellListItem aw-widgets-cellTop aw-widgets-hideCellListSelEffect" role="option" aria-selected="false" tabIndex={0}>
    <div className="sw-row aw-widgets-cellListItemContainer aw-widgets-droptable">
      <div className="h-12 aw-reports-chartContent" id={title} title={title}>
        <div className="sw-row"><div className="sw-column aw-reports-dashboardTemplateInfo">
          <div className="aw-link aw-base-normal aw-reports-reportTitle" aria-disabled="false"><a className="sw-aria-border" aria-label={title} title={title} tabIndex={0}>{title}</a></div>
          <div className="aw-reports-reportTotalFound">Total Objects: {total}</div></div>
          <div className="sw-column aw-reports-dashboardTemplateCommands"><div className="aw-cell-command-bar"><div className="aw-command"><a className="aw-commands-commandIconButton aw-commands-command aw-commandId-Rb0ReportDashboardShowMore aw-commands-commandWrapperHorizontal sw-command-style base-command never-show-command-title aw-commands-label-side" aria-label="More Commands"><div className="aw-commandIcon aw-widgets-groupCommand"><Icon id="cmdMore" cls="aw-commands-svg" /></div><div className="aw-commands-showIconLabel aw-commands-commandIconButtonText">More Commands</div></a></div></div></div>
        </div>
        <div className="sw-row aw-reports-dashboardThumbnail"><div className="aw-chart">{total ? <BarChart data={data} /> : <div style={{ height: 263, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666', fontSize: 12 }}>No data to display</div>}</div></div>
      </div>
    </div>
  </li>
}

export function Home() {
  const { s } = useStore()
  const { nav } = useNav()
  const [full, setFull] = useState<string | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const open = (uid: string) => nav('obj', { uid })
  const tasks = Object.values(s.tasks).filter(t => t.state === 'Started' && t.assignee === ME)
  const changes = Object.values(s.objs).filter(o => o.cls === 'ChangeRevision' && o.owner === ME && !o.status).sort((a, b) => (b.modified || 0) - (a.modified || 0))
  const recent = s.recent.map(u => s.objs[u]).filter(Boolean) as TcObj[]
  const mine = Object.values(s.objs).filter(o => (o.cls === 'ItemRevision' || (o.cls === 'ChangeRevision' && o.type !== 'ChangeNoticeRevision')) && o.owner === ME && (o.modified || 0) > Date.UTC(2026, 11, 1))
  const byType: Record<string, number> = {}; mine.forEach(o => { byType[o.type] = (byType[o.type] || 0) + 1 })
  const colors = ['#0083b8', '#e9b40c', '#dc0000', '#3fa535', '#7b5ea7']
  const data = Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v], i) => ({ label: k, v, color: colors[i % colors.length] }))
  const released = Object.values(s.objs).filter(o => o.status && o.group === 'dba').length
  const fs = (id: string) => () => setFull(full === id ? null : id)
  const cards = { Tasks: true, Recents: true, Changes: true, Reports: true }
  return <Location gateway title="Teamcenter">
    <div className="sw-dynamicLayout-homeLayoutContainer sw-column aw-mashup h-12 w-12"><div className="aw-base-scrollPanel aw-panelBody flex-auto align-self-stretch sw-column sw-column h-12 w-12"><div className="h-12 w-12"><div className="w-12 h-12">
      <div className="aw-grid" style={{ display: 'grid', height: '100%', gridTemplate: '"Tasks Recents Recents" calc(50% - 4px) "Changes Reports Reports" calc(50% - 4px) / calc(33.3333% - 5.33333px) calc(33.3333% - 5.33333px) calc(33.3333% - 5.33333px)', gap: 8, padding: '8px 8px 0px' }}>
        {(!full || full === 'Changes') && cards.Changes && <Card id="Changes" title="Changes" full={full === 'Changes'} onFull={fs('Changes')} cmds={[{ id: 'Awp0LayoutCardViewSwitcher', icon: 'cmdTileView', label: 'List', hideTitle: true, anchor: true, dropdown: true }, { id: 'Awp0GoToChanges', icon: 'cmdGoToSection', label: 'Go to Changes', hideTitle: true, anchor: true, onClick: () => nav('search', { q: '*', type: 'Changes' }) }, { id: 'Awp0CardFind', icon: 'cmdSearch', label: 'Find', hideTitle: true, anchor: true }]}>
          <div className="aw-base-scrollPanel aw-panelBody flex-auto align-self-stretch sw-column">
            {changes.length === 0 ? <EmptyWorkarea icon="graEmptyGeneric128" title="No Open Changes" hint="Your changes will be displayed here once they are created." />
              : <div className="aw-base-scrollPanel sw-adaptivelist-wrap"><div className="page-top" /><CellList items={changes} keyOf={o => o.uid} selected={sel ? [sel] : []} onSelect={k => setSel(k)} onOpen={open} render={o => <DefaultCell o={o} title={o.name} />} cellCmds={o => [{ id: 'Awp0OpenInNewTab', icon: 'cmdOpen', label: 'Open', hideTitle: true, onClick: () => open(o.uid) }]} /><div className="page-bottom" /></div>}
          </div>
        </Card>}
        {(!full || full === 'Reports') && <Card id="Reports" title="Report Dashboard" full={full === 'Reports'} onFull={fs('Reports')} cmds={[{ id: 'Awp0GoToReportsDashboard', icon: 'cmdGoToSection', label: 'Go to Reports', hideTitle: true, anchor: true }]}>
          <div className="aw-base-scrollPanel aw-reports-dashboardTileContent aw-reports-homeDashboard"><div className="aw-base-scrollPanel aw-reports-dashboardTileList justify-center aw-align-horizontal"><div className="page-top" />
            <ul className="aw-widgets-cellListWidget sw-column flex-shrink" role="listbox" aria-label="list" tabIndex={-1}>
              <ReportTile title="My Modified Objects" total={mine.length} data={data} />
              <ReportTile title="My Group Released Objects" total={released} data={[]} />
            </ul><div className="page-bottom" /></div></div>
        </Card>}
        {(!full || full === 'Recents') && <Card id="Recents" title="Recent" full={full === 'Recents'} onFull={fs('Recents')} cmds={[{ id: 'Awp0LayoutCardViewSwitcher', icon: 'cmdAutoViewMode', label: 'Auto', hideTitle: true, anchor: true, dropdown: true }, { id: 'Awp0GoToRecent', icon: 'cmdGoToSection', label: 'Go to Recent', hideTitle: true, anchor: true, onClick: () => nav('search', { q: '*' }) }, { id: 'Awp0CardFind', icon: 'cmdSearch', label: 'Find', hideTitle: true, anchor: true }]}>
          <div className="aw-base-scrollPanel aw-panelBody flex-auto align-self-stretch sw-column"><div className="aw-base-scrollPanel sw-adaptivelist-wrap"><div className="page-top" />
            <CellList items={recent} keyOf={o => o.uid} selected={sel ? [sel] : []} onSelect={k => setSel(k)} onOpen={open} render={o => <ImageCell o={o} />} cellCmds={o => [{ id: 'Awp0OpenInNewTab', icon: 'cmdOpen', label: 'Open', hideTitle: true, onClick: () => open(o.uid) }]} />
            <div className="page-bottom" /></div></div>
        </Card>}
        {(!full || full === 'Tasks') && <Card id="Tasks" title="Tasks" full={full === 'Tasks'} onFull={fs('Tasks')} cmds={[{ id: 'Awp0LayoutCardViewSwitcher', icon: 'cmdTileView', label: 'List', hideTitle: true, anchor: true, dropdown: true }, { id: 'Awp0GoToInbox', icon: 'cmdGoToSection', label: 'Go to Inbox', hideTitle: true, anchor: true, onClick: () => nav('inbox') }, { id: 'Awp0CardFind', icon: 'cmdSearch', label: 'Find', hideTitle: true, anchor: true }]}>
          <div className="aw-base-scrollPanel aw-panelBody flex-auto align-self-stretch sw-column">
            {tasks.length === 0 ? <EmptyWorkarea icon="graEmptyInbox128" title="No Tasks" hint="There are currently no tasks to display." />
              : <div className="aw-base-scrollPanel sw-adaptivelist-wrap"><div className="page-top" /><CellList items={tasks} keyOf={t => t.uid} selected={sel ? [sel] : []} onSelect={k => setSel(k)} onOpen={k => nav('inbox', { task: k })}
                render={t => <DefaultCell title={t.name} sub={objStr(s.objs[t.target])} props={[['Process', s.jobs[t.job]?.template || ''], ['Assigned', fmtDate(t.created)]]} icon={t.type === 'SelectSignoffTask' ? 'typeTask48.svg' : t.type === 'PerformSignoffTask' ? 'typePerformSignoffTask48.svg' : 'typeDoTask48.svg'} />} /><div className="page-bottom" /></div>}
          </div>
        </Card>}
      </div>
    </div></div></div></div>
  </Location>
}
