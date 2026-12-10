import { useState } from 'react'
import { CmdBar, Icon, Lov, Prop, SearchBox, TypeImg, cx, fmtDate } from './ui'
import { CellList, DefaultCell, EmptyWorkarea } from './cells'
import { Location, SelCrumb, WorkHeader } from './Shell'
import { MainToolbar } from './Views'
import { PropColumns, SplmTable, SummaryHeader, WorkareaToolbar, XrtSection, XrtTabs, type Row } from './xrt'
import { useNav } from './nav'
import { useStore } from './store'

function Split2({ left, right, list }: { left: React.ReactNode; right: React.ReactNode; list?: boolean }) {
  return <div className="sw-row flex-auto aw-layout-flexibleWorkarea sw-hasPrimarySelection">
    <div className={cx('sw-column aw-layout-primaryWorkareaLeft aw-layout-summaryList', list ? 'aw-layout-listSummaryList' : 'aw-layout-tableSummaryList', 'flex-auto')}><div className="sw-row h-12 flex-auto sw-workarea-component">{left}</div></div>
    <div className="aw-layout-splitter aw-splitter-showOnHover sw-aria-border" role="button" aria-label="Splitter" tabIndex={0}><div className="aw-layout-splitterLine" /></div>
    <div className="sw-column w-9 flex-auto"><div className="sw-row h-12 flex-auto sw-workarea-component">{right}</div></div>
  </div>
}
const Primary = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="sw-column w-12 h-12 afx-alt-content-background sw-main aw-layout-primaryWorkarea sw-main" role="region" aria-label={label}>{children}</div>
const Secondary = ({ children }: { children: React.ReactNode }) => <div className="sw-row sw-secondary-workarea flex-auto align-self-stretch aw-layout-sublocationContent afx-medium-background sw-main" role="region" aria-label="Details"><div className="sw-full-screen-off"><div className="aw-xrt-summaryXrt aw-base-scrollPanel flex-auto">{children}</div></div></div>
const Count = ({ text }: { text: string }) => <div className="aw-search-breadcrumb sw-row aw-layout-fit"><div className="aw-layout-breadCrumbs"><div className="aw-search-resultsCountArea"><span title={text}>{text}</span></div></div></div>

// ---------------- Access Manager ----------------
type Rule = { c: string; v: string; acl?: string; kids?: Rule[] }
const R = (c: string, v: string, acl?: string, kids?: Rule[]): Rule => ({ c, v, acl, kids })
const RULES: Rule = R('Has Class', 'POM_object', '', [
  R('Current Group Is', 'Sponsor', 'Sponsors'), R('Has Bypass', 'true', 'Bypass'), R('Has Application', 'Any', 'AdminObjectACL', [R('Has Class', 'Fnd0AdminObject', 'Admin Data')]), R('Has Metadata Class', 'Any', 'MetaDataClassACL'),
  R('Has Class', 'POM_application_object', '', [R('Has Class', 'POM_application_object', 'Application Objects')]), R('Has Class', 'POM_object', 'System Objects', [R('Has Class', 'POM_user', 'User Data')]), R('Has Class', 'WorkspaceObject', '', [R('Has Status', 'Any', 'Release Status')]), R('Has Class', 'SavedSearch', '', [R('Is Owned By', 'Any', 'Saved Searches')]),
  R('In Job', 'true', ''), R('In Current Program', 'false', 'Not Current Program'), R('In Inactive Program', 'true', 'Inactive Program'), R('Is Program Member', 'false', 'Not Program Member'), R('In Invisible Program', 'true', 'Invisible Program'), R('Has Status', 'TCM Released', 'TCM Released Rule'), R('Has Status', '', 'Vault'), R('Has Object ACL', 'true', ''),
  R('Has Class', 'POM_application_object', 'Import/Export'), R('In Project', '', 'Projects'), R('Owning Group Has Security', 'Internal', 'Internal Data', [R('Has Class', 'WorkspaceObject', 'Internal Workspace Objects')]), R('Owning Group Has Security', 'External', 'External Data'), R('Has Class', 'POM_object', 'Translation'), R('Has Class', 'Fnd0AuditLog', 'AuditLog Access'), R('Has Class', 'Fnd0DigitalSignature', 'Digital Signature Delete'), R('Has Class', 'TC_Project', ''), R('Has Class', 'POM_application_object', 'Working'), R('Has Class', 'POM_object', 'Effectivity Access'),
])
const ACES: Record<string, [string, string, string, string, string, string][]> = {
  default: [['Owning User', '', '✓', '✓', '✓', '✓'], ['Owning Group', '', '✓', '✓', '', ''], ['System Administration', 'dba', '✓', '✓', '✓', '✓'], ['World', '', '✓', '', '', '']],
  'TCM Released Rule': [['World', '', '✓', '✗', '✗', '✗'], ['System Administration', 'dba', '✓', '', '', '✓']],
  Vault: [['Owning User', '', '✓', '✓', '✓', '✓'], ['World', '', '✓', '', '', '']],
}
export function AccessManager() {
  const { route, nav } = useNav()
  const tab = route.q.t || 'Access Manager Rules'
  const [open, setOpen] = useState<string[]>(['0'])
  const [sel, setSel] = useState('0')
  const rows: Row[] = []; const byKey: Record<string, Rule> = {}
  const walk = (r: Rule, key: string, level: number) => { byKey[key] = r; rows.push({ key, icon: 'typeRule48.svg', level, expandable: !!r.kids?.length, expanded: open.includes(key), cells: [r.c, r.v, r.acl || ''] }); if (open.includes(key)) r.kids?.forEach((k, i) => walk(k, key + '.' + i, level + 1)) }
  walk(RULES, '0', 0)
  const r = byKey[sel] || RULES
  const aces = r.acl ? (ACES[r.acl] || ACES.default) : []
  return <Location title="Access Manager" tabs={['Access Manager Rules', 'Property Groups']} tab={tab} onTab={t => nav('access', { t })} workHeader={<WorkHeader left={<div className="sw-column aw-layout-fit" />} crumb={<SelCrumb text={r.c} />} toolbar={<CmdBar className="aw-use-commandOverflow" cmds={[{ id: 'Am0Import', icon: 'cmdImportExport24', label: 'Import' }, { id: 'Am0Export', icon: 'cmdImportExport24', label: 'Export' }, { id: 'Am0ManageAcl', icon: 'cmdConfigure', label: 'Manage ACL' }, { id: 'Awp0PasteGroup', icon: 'cmdPaste', label: 'Paste', hideTitle: true, disabled: true, dropdown: true }, { id: 'Awp0ViewPanes', icon: 'cmdViewPanes', label: 'Layout Manager', hideTitle: true }]} />} />}>
    {tab === 'Property Groups' ? <div className="sw-column flex-auto"><EmptyWorkarea icon="graEmptyGeneric128" title="No Property Groups" hint="Property groups define read/write access for sets of properties." /></div> :
      <Split2 left={<Primary label="Tree">
        <WorkareaToolbar left={[{ id: 'Am0AddRule', icon: 'cmdAdd', label: 'Add' }, { id: 'Am0Delete', icon: 'cmdRemove', label: 'Delete', disabled: true }, { id: 'Am0Cut', icon: 'cmdCut', label: 'Cut', disabled: true }, { id: 'Am0Paste', icon: 'cmdPaste', label: 'Paste', disabled: true }, { id: 'Am0MoveUp', icon: 'cmdArrowNorthWest24', label: 'Move Up', disabled: true }, { id: 'Am0MoveDown', icon: 'cmdArrowNorthWest24', label: 'Move Down', disabled: true }, { id: 'Am0MoveTop', icon: 'cmdArrowNorthWest24', label: 'Move to Top', disabled: true }, { id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }]} right={[{ id: 'Am0Save', icon: 'cmdSaveAs', label: 'Save', disabled: true }, { id: 'Am0CancelEdits', icon: 'cmdClose', label: 'Cancel Edits', disabled: true }]} />
        <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><SplmTable id="amTree" tree cols={[{ name: 'Condition', width: 250 }, { name: 'Value', width: 150 }, { name: 'ACL Name', width: 200 }]} rows={rows} selected={[sel]} onSelect={setSel} onToggle={k => setOpen(o => o.includes(k) ? o.filter(x => x !== k) : [...o, k])} /></div>
      </Primary>} right={<Secondary>
        <SummaryHeader icon="typeRule48.svg" title={r.c} cmds={[{ id: 'Am0EditRule', icon: 'cmdEdit', label: 'Edit' }, { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true }]} />
        <div className="aw-widgets-multiSelectContainer"><div className="aw-base-scrollPanel"><div className="sw-column aw-layout-wrap flex-shrink" style={{ display: 'flex' }}><div className="aw-xrt-nonColumnAndSection sw-column w-12">
          <XrtSection title="Properties"><PropColumns cols={[[['Condition', r.c], ['Value', r.v]]]} /></XrtSection>
          <XrtSection title="Named ACL"><div className="sw-column" style={{ gap: 6 }}><div style={{ fontSize: 11 }}><Icon id="cmdFullScreen" /> Full Screen</div><Prop name="ACL Name" value={r.acl || ''} />
            {aces.length > 0 && <div style={{ height: 34 + aces.length * 33 }}><SplmTable id="aceTable" cols={[{ name: 'Type of Accessor', width: 170 }, { name: 'ID of Accessor', width: 120 }, { name: 'Read', width: 60 }, { name: 'Write', width: 60 }, { name: 'Delete', width: 60 }, { name: 'Change', width: 70 }]} rows={aces.map((a, i) => ({ key: String(i), cells: a }))} /></div>}
          </div></XrtSection>
        </div></div></div></div>
      </Secondary>} />}
  </Location>
}

// ---------------- Classification Manager ----------------
export function ClassificationManager() {
  const { route, nav } = useNav()
  const tab = route.q.t || 'Classes'
  const [tb, setTb] = useState('Overview')
  const [find, setFind] = useState('')
  const [open, setOpen] = useState(false)
  const kids = [['ICM01', 'Mechanical Components'], ['ICM02', 'Electrical Components'], ['ICM03', 'Fasteners'], ['ICM04', 'Bearings']]
  const [sel, setSel] = useState('SAM')
  const rows: Row[] = [{ key: 'SAM', icon: 'typeClassificationRoot48.svg', level: 0, expandable: true, expanded: open, cells: ['TC Classification Root'] }, ...(open ? kids.map(([k, n]) => ({ key: k, icon: 'typeClassificationRoot48.svg', level: 1, cells: [n] })) : [])].filter(r => !find || String(r.cells[0]).toLowerCase().includes(find.toLowerCase()))
  const name = sel === 'SAM' ? 'TC Classification Root' : kids.find(k => k[0] === sel)?.[1] || ''
  return <Location title="Classification Manager" tabs={['Dashboard', 'Nodes', 'Classes', 'Properties', 'Key LOV']} tab={tab} onTab={t => nav('classification', { t })} workHeader={<WorkHeader left={<Count text={`${tab === 'Classes' ? rows.length : 0} results found for "${tab}"`} />} crumb={tab === 'Classes' ? <SelCrumb text={name} /> : undefined} toolbar={<MainToolbar />} />}>
    {tab !== 'Classes' ? <div className="sw-column flex-auto afx-alt-content-background"><EmptyWorkarea icon="graEmptyClassificationFaded128" title={tab === 'Dashboard' ? 'Classification Dashboard' : `No ${tab} found`} hint={tab === 'Dashboard' ? 'Classified objects: 0 · Classes: 5 · Properties: 0' : `Use New to create ${tab.toLowerCase()}.`} /></div> :
      <Split2 left={<Primary label="Classes">
        <WorkareaToolbar left={[{ id: 'Cls0Filters', icon: 'cmdfilter', label: 'Filters' }, { id: 'Cls0Import', icon: 'cmdImportExport24', label: 'Import' }, { id: 'Cls0New', icon: 'cmdAdd', label: 'New' }, { id: 'Cls0Delete', icon: 'cmdRemove', label: 'Delete' }]} />
        <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><div className="sw-column flex-auto"><SearchBox value={find} onChange={setFind} />
          <SplmTable id="clsTree" tree cols={[{ name: 'Name', width: 400 }]} rows={rows} selected={[sel]} onSelect={setSel} onToggle={() => setOpen(!open)} /></div></div>
      </Primary>} right={<Secondary>
        <SummaryHeader icon="typeClassificationRoot48.svg" title={name} cmds={[{ id: 'Cls0Edit', icon: 'cmdEdit', label: 'Edit' }, { id: 'Cls0ShowAll', icon: 'cmdShow', label: 'Show All' }, { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true }]} />
        <XrtTabs tabs={['Overview', 'Class Attributes', 'Attachments']} active={tb} onSelect={setTb} />
        <div className="aw-widgets-multiSelectContainer"><div className="aw-base-scrollPanel"><div className="sw-column aw-layout-wrap flex-shrink" style={{ display: 'flex' }}><div className="aw-xrt-nonColumnAndSection sw-column w-12">
          {tb === 'Overview' ? <><XrtSection title="Properties"><PropColumns cols={[[['ID', sel], ['Name', name], ['Class Type', 'Group'], ['Create Date', '2026-10-21 15:17:07'], ['Create User', 'infodba'], ['Create Group', 'dba'], ['Modify Date', '2026-10-21 15:17:07'], ['Modify User', 'infodba']]]} /></XrtSection>
            <XrtSection title="Multi-site"><PropColumns cols={[[['Owning Site', 'IMC--1617077813']]]} /></XrtSection></>
            : <XrtSection title={tb}><div className="aw-xrt-objectsetEmpty"><div className="aw-emptyWorkarea"><div className="aw-emptyWorkarea-hint">No {tb} to show</div></div></div></XrtSection>}
        </div></div></div></div>
      </Secondary>} />}
  </Location>
}

// ---------------- Assignment Lists ----------------
export function AssignmentLists() {
  const { route, nav } = useNav()
  const { toast } = useStore()
  const tab = route.q.t || 'My Lists'
  const [lists, setLists] = useState<{ name: string; desc: string }[]>([])
  const [creating, setCreating] = useState(false)
  const [n, setN] = useState('')
  const shown = tab === 'My Lists' ? lists : []
  return <Location title="Assignment Lists" tabs={['My Lists', 'My Group Lists', 'Other Lists']} tab={tab} onTab={t => nav('assignment', { t })} workHeader={<WorkHeader left={<Count text={shown.length ? `${shown.length} results found for "${tab}"` : `No results found for "${tab}"`} />} toolbar={<MainToolbar />} />}>
    <Split2 list left={<Primary label="List">
      <WorkareaToolbar left={[{ id: 'Awp0ModelObjListDisplayToggles', icon: 'cmdTileView', label: 'List', dropdown: true }, { id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }, { id: 'Awp0SelectAll', icon: 'cmdCheckmark', label: 'Select All' }]} />
      <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><div className="sw-column flex-auto">
        {shown.length ? <CellList items={shown} keyOf={l => l.name} render={l => <DefaultCell title={l.name} sub={l.desc || 'Assignment List'} props={[['Owner', 'infodba (infodba)']]} icon="typeTask48.svg" />} />
          : <div className="aw-emptyWorkarea"><Icon id="graEmptyInbox128" cls="sw-image-icon" /><div className="aw-emptyWorkarea-title">Nothing added yet</div><div className="aw-emptyWorkarea-hint">Try creating a new list</div>{tab === 'My Lists' && <a className="aw-link" style={{ marginTop: 12, fontWeight: 600 }} onClick={() => setCreating(true)}>Create Assignment List</a>}</div>}
        {creating && <div className="afx-content-background" style={{ margin: 12, padding: 12, border: '1px solid #d8dce3' }}><label className="sw-required sw-property sw-component"><span className="sw-property-name">Name</span><input className="sw-aria-border sw-property-val" value={n} onChange={e => setN(e.target.value)} autoFocus /></label>
          <div className="sw-row" style={{ gap: 8, marginTop: 8 }}><button type="button" className="sw-button" disabled={!n.trim()} onClick={() => { setLists([...lists, { name: n.trim(), desc: 'TCM Release Process' }]); setCreating(false); setN(''); toast(`Assignment list "${n.trim()}" was created.`) }}><div>Create</div></button><button type="button" className="sw-button sw-button-secondary" onClick={() => setCreating(false)}><div>Cancel</div></button></div></div>}
      </div></div>
    </Primary>} right={<Secondary><div className="aw-emptyWorkarea" style={{ height: '100%' }}><Icon id="graEmptyInbox128" cls="sw-image-icon" /></div></Secondary>} />
  </Location>
}

// ---------------- Workflow Designer ----------------
const WF: [string, string][] = [['Acknowledge Task', 'typeAcknowledgeTask48.svg'], ['Add Status Task', 'typeWorkflowAddStatusTask48.svg'], ...['Align DBOM and EBOM', 'Align Part-Design Revisions', 'CN Effectivity Repropagation', 'CN Fast Track Process', 'CN Process', 'CR Process', 'ChangeItemRevisionDefaultWorkflowTemplate', 'ChangeNoticeRevision Share Workflow', 'ChangeNoticeRevisionDefaultWorkflowTemplate', 'Classification AI Review Classifications'].map(n => [n, 'typeWorkflowTemplate48.svg'] as [string, string]), ['Condition Task', 'typeConditionTask48.svg'], ...['DBOM Multisite Change Process', 'Diagramming Release', 'Diagramming Release - Electrical', 'DiagrammingDefaultWorkflowTemplate'].map(n => [n, 'typeWorkflowTemplate48.svg'] as [string, string]), ['Do Task', 'typeDoTask48.svg'], ...['EBOM Multisite Change Process', 'ECNApprovedExecutingOpen', 'Effectivity Update Workflow', 'EffectivityCutBackImpactedProcess', 'EffectivityCutBackProcess', 'Electrical Design Review', 'Electrical Design Revise', 'Generate Design BOM', 'Generate Part EBOM', 'Generate Product EBOM', 'Integration Framework Notification Process', 'Mfg Add Study For Briefcase Export', 'Mfg Remove Study From Briefcase Export', 'Model Collection Release Workflow', 'NX_ChangeNoticeRevisionDefaultWorkflowTemplate'].map(n => [n, 'typeWorkflowTemplate48.svg'] as [string, string]), ['Or Task', 'typeWorkflowOrTask48.svg'], ...['PR Process', 'Part Discontinue', 'Process', 'PropagateChangeNoticeEffectivity', 'ReqSuspicionMgmtTemplate', 'Requirement Management Workflow Template', 'Requirement Signoff', 'Result Override Approval', 'Review Classifications', 'Review Mail Attachments', 'Review Process'].map(n => [n, 'typeWorkflowTemplate48.svg'] as [string, string]), ['Review Task', 'typeReviewTask48.svg'], ['Review and Apply BOM Markups', 'typeWorkflowTemplate48.svg'], ['Route Task', 'typeRouteTask48.svg'], ...['Session Collaboration Workflow', 'Session Release Workflow', 'Set Frozen Maturity', 'Set Released Maturity', 'Simple Change Workflow', 'Sync MFG Features in EBOM from DBOM', 'Sync Occurrence Alignments', 'TC Close Baseline Process', 'TC Default Baseline Process', 'TC Promote to History Process', 'TCM Release Process', 'TcMfg Alternative EasyPropagation', 'TimeSheetApproval', 'TimeSheetRevise', 'Update Design BOM', 'Update Engineering BOM', 'WorkspaceObjectDefaultWorkflowTemplate'].map(n => [n, 'typeWorkflowTemplate48.svg'] as [string, string]), ['Validate Task', 'typeDoTask48.svg'], ['Task', 'typeTask48.svg']]
const STEPS: Record<string, string[]> = { 'TCM Release Process': ['select-signoff-team', 'perform-signoffs', 'add-status'], 'Review Process': ['select-signoff-team', 'perform-signoffs'], 'CR Process': ['Prepare CR', 'Review CR', 'Approve CR'], 'CN Process': ['Prepare CN', 'Implement', 'Review', 'Release'], 'PR Process': ['Prepare PR', 'Review PR'], 'Simple Change Workflow': ['Review Change', 'Release'] }
export function WorkflowDesigner() {
  const [sel, setSel] = useState<string | null>(null)
  const [find, setFind] = useState('')
  const [chartBy, setChartBy] = useState('Date Modified')
  const list = WF.filter(([n]) => !find || n.toLowerCase().includes(find.toLowerCase()))
  const steps = sel ? (STEPS[sel] || (sel.endsWith('Task') ? [sel] : ['Review', 'Approve'])) : []
  return <Location title="Workflow Designer" workHeader={<WorkHeader left={<Count text={`${list.length} results found for "All Templates"`} />} crumb={sel ? <SelCrumb text={sel} /> : undefined} toolbar={<MainToolbar />} />}>
    <Split2 list left={<Primary label="List">
      <WorkareaToolbar left={[{ id: 'Awp0ModelObjListDisplayToggles', icon: 'cmdTileView', label: 'List', dropdown: true }, { id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }, { id: 'Awp0SelectAll', icon: 'cmdCheckmark', label: 'Select All' }, { id: 'Awp0SearchFilter', icon: 'cmdfilter', label: 'Filters' }]} />
      <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><div className="sw-column flex-auto"><SearchBox value={find} onChange={setFind} />
        <div className="aw-base-scrollPanel flex-auto"><CellList items={list} keyOf={([n]) => n} selected={sel ? [sel] : []} onSelect={k => setSel(k === sel ? null : k)} render={([n, img]) => <div className="aw-default-cell sw-row"><div className="sw-cell-image"><TypeImg name={img} cls="aw-base-icon aw-type-icon" /></div><div className="sw-column justify-center"><div className="aw-widgets-cellListCellTitleBlock"><div className="aw-base-normal"><span className="aw-widgets-cellListCellTitle" title={n}>{n}</span></div><label className="sw-cell-valName">infodba (infodba)</label></div><div className="sw-defaultCell-properties"><Icon id="cmdCheckmark" cls="aw-base-icon" /></div></div></div>} /></div>
      </div></div>
    </Primary>} right={<Secondary>
      {!sel ? <div className="sw-column" style={{ padding: 8, height: '100%' }}>
        <div style={{ textAlign: 'center', fontWeight: 600, fontSize: 16, margin: '12px 0' }}>Filter Results by Date Modified</div>
        <div style={{ width: 300 }}><Lov name="Chart by" value={chartBy} options={['Date Modified', 'Owner', 'Type']} onChange={setChartBy} /></div>
        <svg viewBox="0 0 1100 640" style={{ flex: 1, width: '100%' }}><text x="250" y="70" textAnchor="middle" fontSize="12">66</text><rect x="190" y="80" width="120" height="510" fill="#0083b8" /><text x="250" y="615" textAnchor="middle" fontSize="12" fill="#666">October 18 To 25, 2026</text>
          <text x="820" y="545" textAnchor="middle" fontSize="12">1</text><rect x="760" y="555" width="120" height="35" fill="#e9b40c" /><text x="820" y="615" textAnchor="middle" fontSize="12" fill="#666">October 25 To 31, 2026</text></svg>
      </div> : <>
        <SummaryHeader icon={WF.find(w => w[0] === sel)?.[1]} title={sel} headerProps={[['Owner', 'infodba (infodba)', () => { }], ['Date Modified', fmtDate(Date.UTC(2026, 9, 21))]]} cmds={[{ id: 'Wf0Edit', icon: 'cmdEdit', label: 'Edit' }, { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true }]} />
        <XrtTabs tabs={['Layout', 'Properties']} active="Layout" onSelect={() => { }} />
        <svg viewBox={`0 0 ${180 + steps.length * 190} 220`} style={{ width: '100%', background: '#fff', margin: 8 }}>
          <circle cx="60" cy="110" r="26" fill="#3fa535" /><text x="60" y="150" textAnchor="middle" fontSize="12">Start</text>
          {steps.map((st, i) => { const x = 130 + i * 190; return <g key={st}><line x1={i === 0 ? 86 : x - 60} y1="110" x2={x} y2="110" stroke="#5b6577" strokeWidth="1.5" markerEnd="url(#ar)" /><rect x={x} y="80" width="130" height="60" rx="4" fill="#f4f8fb" stroke="#007a87" /><text x={x + 65} y="115" textAnchor="middle" fontSize="12">{st}</text></g> })}
          <line x1={130 + steps.length * 190 - 60} y1="110" x2={130 + steps.length * 190 - 6} y2="110" stroke="#5b6577" strokeWidth="1.5" />
          <circle cx={130 + steps.length * 190 + 20} cy="110" r="26" fill="#dc0000" /><text x={130 + steps.length * 190 + 20} y="150" textAnchor="middle" fontSize="12">Finish</text>
          <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#5b6577" /></marker></defs>
        </svg>
      </>}
    </Secondary>} />
  </Location>
}

// ---------------- Query Builder ----------------
const QUERIES = ['Item...', 'Item Revision...', 'Dataset...', 'Change...', 'General...', 'Checked-Out', 'Recently Modified', 'Workflow Process', 'Admin - Employee Information', 'Admin - Object Audit']
export function QueryBuilder() {
  const [sel, setSel] = useState('Item...')
  const [find, setFind] = useState('')
  const list = QUERIES.filter(q => !find || q.toLowerCase().includes(find.toLowerCase()))
  return <Location title="Query Builder" workHeader={<WorkHeader left={<Count text={`${list.length} results found for "All Queries"`} />} crumb={<SelCrumb text={sel} />} toolbar={<MainToolbar />} />}>
    <Split2 list left={<Primary label="List">
      <WorkareaToolbar left={[{ id: 'Awp0ModelObjListDisplayToggles', icon: 'cmdTileView', label: 'List', dropdown: true }, { id: 'Qb0New', icon: 'cmdAdd', label: 'New' }, { id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }]} />
      <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><div className="sw-column flex-auto"><SearchBox value={find} onChange={setFind} />
        <CellList items={list} keyOf={q => q} selected={[sel]} onSelect={setSel} render={q => <DefaultCell title={q} sub="Local Query" props={[['Owner', 'infodba (infodba)']]} icon="typeSearchFolder48.svg" />} /></div></div>
    </Primary>} right={<Secondary>
      <SummaryHeader icon="typeSearchFolder48.svg" title={sel} headerProps={[['Owner', 'infodba (infodba)', () => { }], ['Query Type', 'Local Query']]} cmds={[{ id: 'Qb0Edit', icon: 'cmdEdit', label: 'Edit' }, { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true }]} />
      <XrtTabs tabs={['Overview']} active="Overview" onSelect={() => { }} />
      <div className="aw-widgets-multiSelectContainer"><div className="aw-base-scrollPanel"><div className="sw-column aw-layout-wrap flex-shrink" style={{ display: 'flex' }}><div className="aw-xrt-nonColumnAndSection sw-column w-12">
        <XrtSection title="Properties"><PropColumns cols={[[['Name', sel], ['Description', 'Find ' + sel.replace('...', '').toLowerCase() + ' objects'], ['Query Class', sel.startsWith('Dataset') ? 'Dataset' : sel.startsWith('Change') ? 'ChangeItemRevision' : 'Item'], ['Search Class', sel.startsWith('Item Revision') ? 'ItemRevision' : 'Item']]]} /></XrtSection>
        <XrtSection title="Search Criteria"><div style={{ height: 34 + 4 * 33 }}><SplmTable id="qbCriteria" cols={[{ name: 'Attribute', width: 200 }, { name: 'Display Name', width: 200 }, { name: 'Operator', width: 120 }]} rows={[['item_id', 'Item ID', '='], ['object_name', 'Name', '='], ['object_type', 'Type', '='], ['owning_user.user_id', 'Owning User', '=']].map((r, i) => ({ key: String(i), cells: r }))} /></div></XrtSection>
      </div></div></div></div>
    </Secondary>} />
  </Location>
}
