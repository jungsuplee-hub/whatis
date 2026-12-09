import { useMemo, useState, type ReactNode } from 'react'
import { useStore } from './store'
import {
  ASIL, COMPONENTS, DOC_STATUS, DOC_WORKFLOW, GEN_SEVERITY, GEN_STATUS, LINK_ROLES, PRIORITY, REQ_SEVERITY, REQ_STATUS, RESULTS, TESTRUN_STATUS, TYPES,
  VERIFICATION, actionsFor, runQuery, statusOpt, typeDef, workflowFor, type WfAction,
} from './model'
import * as ops from './ops'
import { Avatar, Btn, Dot, Field, I, PSep, PTool, Progress, Toggle, TypeIcon } from './ui'
import { ACT, PORTAL, img } from './assets'

interface ANode { id: string; label: string; icon?: string; small?: string; children?: ANode[] }
// Tree, labels and icons measured on the real Polarion 2612 project administration navigator.
const TI = (f: string) => img('ria/images/topicIcons/' + f)
const TS = (f: string) => img('ria/images/topicIconsSmall/' + f)
const g = (id: string, label: string, icon: string, small: string, kids: [string, string][]): ANode => ({ id, label, icon, small, children: kids.map(([cid, cl]) => ({ id: cid, label: cl })) })
const TREE: ANode[] = [
  { id: 'overview', label: 'Project', icon: TI('project.svg') },
  g('users-group', 'User Management', TI('users.svg'), TS('users.svg'), [['users', 'Users'], ['roles', 'Roles'], ['access', 'Access Management'], ['permissions', 'Permissions Management']]),
  g('wi-group', 'Work Items', TI('workItems.svg'), TS('workItems.svg'), [['auto-assignment', 'Auto-assignment'], ['calculated-fields', 'Calculated Fields'], ['categories', 'Categories'], ['custom-fields', 'Custom Fields'], ['enumerations', 'Enumerations'], ['wi-export', 'Export Templates'], ['field-filtering', 'Field Filtering'], ['form-configuration', 'Form Configuration'], ['form-menus', 'Form Menus'], ['link-roles', 'Linking'], ['wi-planning', 'Planning'], ['queries', 'Queries'], ['read-only', 'Read-only Fields'], ['round-trip', 'Round-trip Template'], ['table-config', 'Table Configuration'], ['time-points', 'Time Points'], ['types', 'Types'], ['voting', 'Voting'], ['work-records', 'Work Records'], ['workflow', 'Workflow']]),
  g('doc-group', 'Documents & Pages', TI('documentsAndWiki.svg'), TS('documentsAndWiki.svg'), [['pdf-export', 'Configure PDF Export Template'], ['doc-custom-fields', 'Document Custom Fields'], ['document-types', 'Document Types'], ['doc-workflow', 'Document Workflow'], ['doc-sidebar', 'Document Properties Sidebar'], ['wi-sidebar', 'Work Item Properties Sidebar'], ['manual-merge', 'Manual Merge Actions'], ['auto-merge', 'Automatic Merge Actions'], ['velocity-widgets', 'Velocity Widgets']]),
  g('col-group', 'Collections', TI('collectionsTopic.svg'), TS('collectionsTopic.png'), [['col-custom-fields', 'Collection Custom Fields']]),
  g('test-group', 'Testing', TI('testruns.svg'), TS('tests.svg'), [['test-runs-admin', 'Configuration'], ['test-exec-form', 'Test Execution Form'], ['test-export', 'Test Export Templates'], ['test-results', 'Test Results'], ['tr-custom-fields', 'Test Run Custom Fields'], ['trec-custom-fields', 'Test Record Custom Fields'], ['test-run-types', 'Test Run Types'], ['test-run-workflow', 'Test Run Workflow'], ['test-steps', 'Test Steps'], ['test-params', 'Test Parameters Library']]),
  g('plans-group', 'Plans', TI('plans.svg'), TS('plans.svg'), [['plan-custom-fields', 'Plan Custom Fields'], ['plan-statuses', 'Plan Statuses'], ['plan-templates', 'Plan Templates']]),
  { id: 'variants-admin', label: 'Variants', icon: TI('variants.svg') },
  g('portal-group', 'Portal', TI('portal.svg'), TS('portal.svg'), [['shortcuts', 'Shortcuts'], ['fav-shortcuts', 'Default Favorite Shortcuts'], ['views', 'Views'], ['topics', 'Topics'], ['languages', 'Languages']]),
  g('reports-group', 'Reports', TI('reports.svg'), TS('reports.svg'), [['report-descriptors', 'Report Descriptors'], ['wi-metrics', 'Work Item Metrics'], ['wi-quality', 'Work Item Quality Report'], ['process-quality', 'Process Quality Report'], ['source-reports', 'Source Code Reports']]),
  g('build-group', 'Building', TI('builds.svg'), TS('builds.svg'), [['artifacts', 'Artifacts'], ['descriptors', 'Descriptors'], ['wi-reports', 'Work Item Reports'], ['cicd', 'CI/CD Integration']]),
  g('notif-group', 'Notifications', TI('notification.svg'), TS('notification.svg'), [['notifications', 'Events and Targets'], ['notif-layouts', 'Layouts']]),
  { id: 'maintenance', label: 'Maintenance', icon: TI('indexAndCache.svg') },
  g('script-group', 'Scripting', TI('integrations.svg'), TS('integrations.svg'), [['scripting', 'Scripts'], ['save-hooks', 'Save Hooks'], ['script-monitor', 'Script Monitor']]),
  g('repo-group', 'Repositories', TI('repository.svg'), TS('repository.svg'), [['repo-config', 'Configuration'], ['resource-trace', 'Resource Traceability']]),
  g('conn-group', 'Connectors', img('icons/default/topicIcons/Arrows_02-redo.svg'), img('icons/default/topicIconsSmall/Arrows_02-redo.svg'), [['integrations', 'Settings'], ['doors-import', 'Doors Import']]),
  g('ld-group', 'Linked Data', img('icons/default/topicIcons/globe.svg'), img('icons/default/topicIconsSmall/globe.svg'), [['ld-assoc', 'Linked Data Associations'], ['ld-mapping', 'Linked Data Mapping'], ['ld-appearance', 'Linked Data Appearance']]),
  { id: 'properties', label: 'Configuration Properties', icon: TI('configurationProperties.svg') },
]
// Repository-level (Global Administration) tree: server-wide settings incl. the AI features of 2612.
const GLOBAL_TREE: ANode[] = [
  { id: 'licenses', label: 'License', icon: TI('license.svg') },
  { id: 'templates', label: 'Project Templates', icon: TI('projectTemplate.svg') },
  g('ai-group', 'AI Services', PORTAL.copilot, PORTAL.copilot, [['copilot', 'Polarion Copilot'], ['mcp', 'MCP Server & REST API']]),
  { id: 'properties', label: 'Configuration Properties', icon: TI('configurationProperties.svg') },
]

const allNodes = [...TREE, ...GLOBAL_TREE]
export const ADMIN_LABELS: Record<string, string> = Object.fromEntries(allNodes.flatMap(n => [[n.id, n.label], ...(n.children || []).map(c => [c.id, c.label])]))
const GLOBAL_IDS = new Set(GLOBAL_TREE.flatMap(n => [n.id, ...(n.children || []).map(c => c.id)]).filter(x => x !== 'properties'))

export function AdminView({ navOpen, setNavOpen }: { navOpen: boolean; setNavOpen: (b: boolean) => void }) {
  const st = useStore()
  const sel = st.route.id || 'overview'
  const [scope, setScope] = useState<'project' | 'global'>(GLOBAL_IDS.has(sel) ? 'global' : 'project')
  const [open, setOpen] = useState<Record<string, boolean>>(() => { const o: Record<string, boolean> = {}; for (const n of allNodes) if (n.children?.some(c => c.id === sel)) o[n.id] = true; return o })
  const [filter, setFilter] = useState('')
  const f = filter.trim().toLowerCase()
  const tree = (scope === 'global' ? GLOBAL_TREE : TREE).map(n => !f ? n : n.label.toLowerCase().includes(f) ? n : n.children ? { ...n, children: n.children.filter(c => c.label.toLowerCase().includes(f)) } : null).filter((n): n is ANode => !!n && (!f || n.label.toLowerCase().includes(f) || !!n.children?.length))
  const go = (id: string) => st.nav({ view: 'admin', id })
  return <>
    <nav className={'pd-nav pd-nav-admin pd-an' + (navOpen ? '' : ' pd-an-mini')} aria-label="Administration" onDoubleClick={e => { if (e.target === e.currentTarget) setNavOpen(!navOpen) }}>
      <div className="pd-nav-scroll">
        <button type="button" className="pd-an-top" onClick={() => scope === 'global' ? (setScope('project'), go('overview')) : st.nav({ view: 'home' })}><img src={TI('backArrow.svg')} alt="" /><span>{scope === 'global' ? 'Return to Project Administration' : 'Return to Project'}</span></button>
        {scope === 'project' && <button type="button" className="pd-an-top" onClick={() => { setScope('global'); go('licenses') }}><img src={TI('administrationGlobal.svg')} alt="" /><span>Global Administration</span></button>}
        <button type="button" className="pd-an-top" onClick={() => st.toast('Polarion Help: docs.sw.siemens.com › Polarion › Administrator’s Guide', 'info')}><img src={TI('help.svg')} alt="" /><span>Help</span></button>
        <div className="pd-an-sep" />
        <div className="pd-an-filter"><input value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter administration topics" /></div>
        <ul className="pd-an-tree">{tree.map(n => {
          const isOpen = !!f || !!open[n.id]
          return <li key={n.id}>
            <div className={'pd-an-row' + (sel === n.id ? ' sel' : '')}>
              {n.children ? <button type="button" className="pd-an-exp" aria-label={isOpen ? 'Collapse' : 'Expand'} onClick={() => setOpen(o => ({ ...o, [n.id]: !o[n.id] }))}><img src={img('ria/images/tree/' + (isOpen ? 'T-_lite.svg' : 'T+_lite.svg'))} alt="" /></button> : <span className="pd-an-exp" />}
              <button type="button" className="pd-an-btn" onClick={() => n.children ? (setOpen(o => ({ ...o, [n.id]: true })), go(n.children[0].id)) : go(n.id)}><img src={n.icon} alt="" /><span>{n.label}</span></button>
            </div>
            {n.children && isOpen && <ul>{n.children.map((c, i) => <li key={c.id}><div className={'pd-an-row sub' + (sel === c.id ? ' sel' : '')}>
              <img className="pd-an-line" src={img('ria/images/tree/' + (i === n.children!.length - 1 ? 'L.gif' : 'T.gif'))} alt="" />
              <button type="button" className="pd-an-btn" onClick={() => go(c.id)}><img src={n.small} alt="" /><span>{c.label}</span></button>
            </div></li>)}</ul>}
          </li>
        })}</ul>
      </div>
    </nav>
    <main className="pd-main pd-admin-main"><div className={'pd-page pd-admin' + (sel === 'overview' ? ' pd-admin-form' : '')}>
      {!st.me.admin && <div className="pd-warnbar"><I n="lock" />{st.me.name} has no administration permissions – changes are disabled.</div>}
      <AdminPage id={sel} />
    </div></main>
  </>
}

function H({ children, sub }: { children: ReactNode; sub?: ReactNode }) { return <><h1 className="pd-admin-h">{children}</h1>{sub && <p className="pd-muted pd-admin-sub">{sub}</p>}</> }

function AdminPage({ id }: { id: string }) {
  switch (id) {
    case 'overview': return <ProjectAdmin />
    case 'access': return <PermissionsAdmin />
    case 'users': return <UsersAdmin />
    case 'roles': return <RolesAdmin />
    case 'permissions': return <PermissionsAdmin />
    case 'types': return <TypesAdmin />
    case 'enumerations': return <EnumAdmin />
    case 'custom-fields': return <CustomFieldsAdmin />
    case 'calculated-fields': return <CalcAdmin />
    case 'workflow': return <WorkflowAdmin />
    case 'link-roles': return <LinkRolesAdmin />
    case 'form-configuration': return <FormConfigAdmin />
    case 'document-types': case 'doc-workflow': return <DocTypesAdmin />
    case 'round-trip': return <RoundTripAdmin />
    case 'test-runs-admin': case 'test-run-types': return <TestAdmin />
    case 'notifications': return <NotificationsAdmin />
    case 'copilot': return <CopilotAdmin />
    case 'mcp': return <McpAdmin />
    case 'integrations': return <IntegrationsAdmin />
    case 'scripting': return <ScriptingAdmin />
    case 'licenses': return <LicensesAdmin />
    case 'properties': return <PropertiesAdmin />
    case 'templates': return <TemplatesAdmin />
    default: return <GenericAdmin id={id} />
  }
}
function GenericAdmin({ id }: { id: string }) {
  return <><H sub="Project-level configuration stored in the project's .polarion folder of the repository.">{ADMIN_LABELS[id] || 'Administration'}</H>
    <div className="pd-admin-generic"><p>This configuration page exists in Polarion 2612 administration. In this demonstration its settings are shown read-only; the topics with live demo content are <b>Project</b>, <b>Users</b>, <b>Roles</b>, <b>Permissions Management</b>, <b>Types</b>, <b>Enumerations</b>, <b>Custom Fields</b>, <b>Calculated Fields</b>, <b>Workflow</b>, <b>Linking</b>, <b>Form Configuration</b>, <b>Document Types</b>, <b>Testing › Configuration</b>, <b>Notifications</b>, <b>Scripting</b>, <b>Connectors › Settings</b> and, under Global Administration, <b>License</b>, <b>Project Templates</b> and <b>AI Services</b>.</p></div></>
}

function ProjectAdmin() {
  const st = useStore()
  const { project, db, user, act } = st
  const [edit, setEdit] = useState(false)
  const [d, setD] = useState({ name: project.name, lead: project.lead, description: project.description })
  const canEdit = !!st.me.admin
  const save = () => { act(x => { const pr = x.projects.find(q => q.id === project.id); if (pr) { pr.name = d.name; pr.lead = d.lead; pr.description = d.description } }, 'Project saved'); setEdit(false) }
  const cancel = () => { setD({ name: project.name, lead: project.lead, description: project.description }); setEdit(false) }
  const R = (label: ReactNode, v: ReactNode, req = false) => <div className="pd-pf-row"><label>{req && <i>*</i>}{label}:</label><div className="pd-pf-v">{v}</div></div>
  return <>
    <div className="pd-tbar pd-pf-tbar">
      <PTool icon={ACT('edit.gif')} label="Edit" title="Edit (ALT + E)" disabled={edit || !canEdit} onClick={() => setEdit(true)} />
      <PTool icon={ACT('save.gif')} label="Save" title="Save (CTRL + S)" disabled={!edit} onClick={save} />
      <PTool icon={ACT('cancel.gif')} label="Cancel" title="Cancel" disabled={!edit} onClick={cancel} />
      <PTool icon={ACT('delete.gif')} label="Delete" disabled={!canEdit} onClick={() => st.toast('Deleting a project is disabled in this demo', 'warn')} />
      <PTool icon={ACT('unmark.gif')} label="Unmark" disabled={!canEdit} onClick={() => st.toast('Unmark removes the project marker from its repository folder – disabled in this demo', 'info')} />
      <PTool icon={ACT('move.gif')} label="Move" disabled={!canEdit} onClick={() => st.toast('Moving a project to another group is disabled in this demo', 'info')} />
      <span className="pd-flex" />
      <PTool icon={img('ria/images/control/history.png')} title="History" onClick={() => st.toast('Project configuration history: revision ' + db.rev, 'info')} />
      <PSep />
      <PTool icon={img('ria/images/control/prev_wi.gif')} title="Previous Item" disabled />
      <PTool icon={img('ria/images/control/next_wi.gif')} title="Next Item" disabled />
      <PSep />
      <PTool icon={ACT('refreshBtn.png')} title="Refresh" onClick={() => st.toast('Refreshed', 'info')} />
    </div>
    <div className="pd-pf">
      {R('Name', edit ? <input value={d.name} onChange={e => setD({ ...d, name: e.target.value })} /> : <b>{project.name}</b>, true)}
      {R('ID', <b>{project.id}</b>, true)}
      {R('Lead', edit ? <select value={d.lead} onChange={e => setD({ ...d, lead: e.target.value })}>{db.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select> : <b>{user(project.lead).name}</b>)}
      {R('Active', <input type="checkbox" className="pd-pf-chk" checked readOnly tabIndex={edit ? 0 : -1} onChange={() => st.toast('Deactivating the project is disabled in this demo', 'info')} />)}
      {R('Start', <b>2026-05-04</b>)}
      {R('Finish', <b>2027-09-30</b>)}
      {R('Tracker Prefix', <b>{project.prefix}</b>)}
      {R('Location', <span className="pd-pf-link">/{project.group.join('/')}/{project.id}</span>)}
      {R('Lock Work Records Date', <span />)}
      {R('Icon', <span className="pd-pf-pick"><span className="pd-pf-icon"><img src={img('icons/default/topicIcons/App_981-v-model.svg')} alt="" /></span><button type="button" disabled={!edit}>Select</button><button type="button" className="pd-pf-def" disabled={!edit}>Default</button></span>)}
      {R('Color', <span className="pd-pf-pick"><span className="pd-pf-color" style={{ background: project.color }} /><button type="button" disabled={!edit}>Select</button><button type="button" className="pd-pf-def" disabled={!edit}>Default</button></span>)}
    </div>
    <div className="pd-pf-sec"><b>Description</b><button type="button" title="Edit" disabled={!canEdit} onClick={() => setEdit(true)}><img src={ACT('edit.gif')} alt="" /></button></div>
    <div className="pd-pf-desc">{edit ? <textarea rows={4} value={d.description} onChange={e => setD({ ...d, description: e.target.value })} /> : <b>{project.description}</b>}</div>
    <div className="pd-pf-meta">Created from template <b>{project.template}</b> · repository revision {db.rev}</div>
  </>
}

function UsersAdmin() {
  const { db } = useStore()
  return <><H sub="Users with access to this project and their licenses.">Users</H>
    <table className="pd-table"><thead><tr><th>User</th><th>ID</th><th>E-mail</th><th>Project roles</th><th>License</th></tr></thead><tbody>{db.users.map(u => <tr key={u.id}><td><span className="pd-usertag"><Avatar u={u} s={22} />{u.name}</span></td><td><code className="pd-code">{u.id}</code></td><td>{u.email}</td><td>{u.admin ? 'project_admin, project_assignable' : u.license === 'Reviewer' ? 'project_reviewer' : 'project_assignable'}</td><td>{u.license}</td></tr>)}</tbody></table></>
}
function RolesAdmin() {
  const roles = [['project_admin', 'Full administration of the project'], ['project_assignable', 'Can be assigned to Work Items'], ['project_reviewer', 'Read, comment, approve and sign (Reviewer license)'], ['project_safety_manager', 'Approves ASIL C/D requirements and signs safety documents'], ['project_guest', 'Read-only access']]
  return <><H sub="Project roles are assigned to users and groups and drive permissions, workflow conditions and approvals.">Roles</H><table className="pd-table"><thead><tr><th>Role</th><th>Description</th></tr></thead><tbody>{roles.map(r => <tr key={r[0]}><td><code className="pd-code">{r[0]}</code></td><td>{r[1]}</td></tr>)}</tbody></table></>
}
function PermissionsAdmin() {
  const roles = ['project_admin', 'project_assignable', 'project_reviewer', 'project_guest']
  const perms = ['Work Items: Read', 'Work Items: Create', 'Work Items: Modify', 'Work Items: Delete', 'Work Items: Modify field “ASIL”', 'Documents: Modify', 'Documents: Sign', 'Comments: Create', 'Test Runs: Execute', 'Test Runs: Create', 'Baselines: Create', 'Plans: Modify', 'Administration: Access']
  const init: Record<string, boolean> = {}
  perms.forEach((p, i) => roles.forEach((r, j) => { init[p + r] = j === 0 || (j === 1 && i < 12 && i !== 3 && i !== 4) || (j === 2 && [0, 6, 7].includes(i)) || (j === 3 && i === 0) }))
  const [m, setM] = useState(init)
  return <><H sub="Grant or deny permissions per role. Per-field permissions protect safety-relevant fields.">Permissions Management</H>
    <table className="pd-table pd-perm"><thead><tr><th>Permission</th>{roles.map(r => <th key={r}>{r}</th>)}</tr></thead><tbody>{perms.map(p => <tr key={p}><td>{p}</td>{roles.map(r => <td key={r} className="c"><button type="button" className={'pd-permbtn ' + (m[p + r] ? 'grant' : 'deny')} onClick={() => setM(x => ({ ...x, [p + r]: !x[p + r] }))}>{m[p + r] ? 'Granted' : 'Denied'}</button></td>)}</tr>)}</tbody></table></>
}
function TypesAdmin() {
  const { items, project } = useStore()
  return <><H sub={<>Work Item types of the project (<code className="pd-code">.polarion/tracker/fields/workitem-type-enum.xml</code>).</>}>Work Item Types</H>
    <table className="pd-table"><thead><tr><th>Icon</th><th>ID</th><th>Name</th><th>Color</th><th>Description</th><th>Items</th></tr></thead><tbody>{TYPES.map(t => <tr key={t.id}><td><TypeIcon t={t.id} s={18} /></td><td><code className="pd-code">{t.id}</code></td><td>{t.name}</td><td><span className="pd-swatch" style={{ background: t.color }} />{t.color}</td><td className="pd-small">{t.description}</td><td>{Object.values(items).filter(w => w.type === t.id && w.project === project.id).length}</td></tr>)}</tbody></table></>
}
function EnumAdmin() {
  const enums: [string, { id: string; name: string; color?: string }[]][] = [['status-enum.xml', GEN_STATUS], ['systemrequirement-status-enum.xml', REQ_STATUS], ['softwarerequirement-severity-enum.xml', REQ_SEVERITY], ['task-severity-enum.xml', GEN_SEVERITY], ['priority-enum.xml', PRIORITY], ['testrun-status-enum.xml', TESTRUN_STATUS], ['testing/test-result-enum.xml', RESULTS], ['asil-enum.xml', ASIL.map(a => ({ id: a.replace(' ', '_'), name: a }))], ['verification-method-enum.xml', VERIFICATION.map(a => ({ id: a.toLowerCase(), name: a }))], ['component-enum.xml', COMPONENTS.map(a => ({ id: a.toLowerCase(), name: a }))]]
  const [sel, setSel] = useState(enums[1][0])
  const e = enums.find(x => x[0] === sel)!
  return <><H sub="Enumerations define the allowed values of fields. Type-specific enumerations override the default (e.g. systemrequirement-status-enum.xml).">Enumerations</H>
    <div className="pd-admin-split"><div className="pd-admin-list">{enums.map(x => <button type="button" key={x[0]} className={sel === x[0] ? 'on' : ''} onClick={() => setSel(x[0])}>{x[0]}</button>)}</div>
      <table className="pd-table"><thead><tr><th>ID</th><th>Name</th><th>Color</th><th>Default</th></tr></thead><tbody>{e[1].map((o, i) => <tr key={o.id}><td><code className="pd-code">{o.id}</code></td><td>{o.color && <Dot c={o.color} />} {o.name}</td><td>{o.color || ''}</td><td>{i === 0 ? '✓' : ''}</td></tr>)}</tbody></table></div></>
}
function CustomFieldsAdmin() {
  const rows = [['systemrequirement', 'targetVersion', 'Target Version', 'enum:version'], ['systemrequirement', 'noSoftwareCoverage', 'Not Covered by Software Requirements', 'boolean'], ['systemrequirement, softwarerequirement', 'asil', 'ASIL', 'enum:asil'], ['systemrequirement, softwarerequirement', 'verificationMethod', 'Verification Method', 'enum:verification-method'], ['systemrequirement, softwarerequirement', 'component', 'Component', 'enum:component'], ['*', 'cybersecurity', 'Cybersecurity relevant', 'boolean'], ['risk', 'severityRating', 'Severity Rating', 'integer'], ['risk', 'occurrenceRating', 'Occurrence Rating', 'integer'], ['risk', 'detectionRating', 'Detection Rating', 'integer'], ['risk', 'rpn', 'Risk Priority', 'integer (calculated)'], ['risk', 'causes', 'Potential Cause(s)', 'text'], ['risk', 'controls', 'Current Controls', 'text'], ['risk', 'recommendedActions', 'Recommended Actions', 'text'], ['risk', 'rpnNew', 'New Risk Priority', 'integer (calculated)'], ['systemtestcase, softwaretestcase', 'testType', 'Test Type', 'enum:test-type'], ['systemtestcase, softwaretestcase', 'environment', 'Test Environment', 'enum:environment']]
  return <><H sub="Custom fields per Work Item type (<type>-custom-fields.xml).">Custom Fields</H><table className="pd-table"><thead><tr><th>Work Item type(s)</th><th>ID</th><th>Name</th><th>Type</th></tr></thead><tbody>{rows.map(r => <tr key={r[0] + r[1]}><td className="pd-small">{r[0]}</td><td><code className="pd-code">{r[1]}</code></td><td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody></table></>
}
function CalcAdmin() {
  return <><H sub="Calculated fields are computed by Polarion whenever an input field changes (risk-calculated-fields.xml).">Calculated Fields</H>
    <pre className="pd-xml">{`<calculated-fields>
  <calculated-field id="rpn">
    <multiply>
      <field>occurrenceRating</field>
      <field>detectionRating</field>
      <field>severityRating</field>
    </multiply>
  </calculated-field>
  <calculated-field id="rpnNew">
    <multiply>
      <field>occurrenceRatingNew</field>
      <field>detectionRatingNew</field>
      <field>severityRatingNew</field>
    </multiply>
  </calculated-field>
</calculated-fields>`}</pre></>
}

function WorkflowAdmin() {
  const st = useStore()
  const [type, setType] = useState('systemrequirement')
  const [sel, setSel] = useState<WfAction | null>(null)
  const wf = workflowFor(type)
  const statuses = (type === 'systemrequirement' || type === 'softwarerequirement') ? REQ_STATUS : GEN_STATUS
  const LAYOUT: Record<string, [number, number]> = { draft: [40, 135], reviewed: [340, 30], approved: [640, 135], rejected: [340, 245], open: [30, 135], inprogress: [250, 30], done: [470, 135], verified: [690, 30], reopened: [250, 245], }
  const pos: Record<string, { x: number; y: number }> = {}
  statuses.forEach((s, i) => { const l = LAYOUT[s.id] || (s.id === 'rejected' ? [690, 245] : [30 + i * 160, 290]); pos[s.id] = { x: l[0], y: s.id === 'rejected' && !(type === 'systemrequirement' || type === 'softwarerequirement') ? 245 : l[1] } })
  if (!(type === 'systemrequirement' || type === 'softwarerequirement')) pos.rejected = { x: 690, y: 245 }
  const W = 860
  const edges = wf.flatMap(a => a.from.map(f => ({ a, f, t: a.to })))
  return <><H sub="Graphical workflow designer. Select a transition to see its conditions and functions.">Workflow</H>
    <div className="pd-row"><Field label="Work Item type"><select value={type} onChange={e => { setType(e.target.value); setSel(null) }}>{TYPES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field><span className="pd-muted pd-small">File: .polarion/tracker/workflow/{(type === 'systemrequirement' || type === 'softwarerequirement') ? type : 'workitem'}-workflow.xml</span></div>
    <div className="pd-wf-designer">
      <svg viewBox={`0 0 ${W} 320`} width="100%">
        <defs><marker id="pd-wfa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#4c4c68" /></marker></defs>
        {edges.map((e, i) => { const A = pos[e.f], B = pos[e.t]; if (!A || !B) return null; const cx1 = A.x + 75, cy1 = A.y + 22, cx2 = B.x + 75, cy2 = B.y + 22; const dx = cx2 - cx1, dy = cy2 - cy1, len = Math.hypot(dx, dy) || 1; const nx = -dy / len, ny = dx / len; const bend = 34; const ux = dx / len, uy = dy / len; const sx = cx1 + ux * 70 + nx * 8, sy = cy1 + uy * 24 + ny * 8, ex = cx2 - ux * 72 + nx * 8, ey = cy2 - uy * 26 + ny * 8; const mx = (sx + ex) / 2 + nx * bend, my = (sy + ey) / 2 + ny * bend; const on = sel?.id === e.a.id; return <g key={i} className={'pd-wf-edge' + (on ? ' on' : '')} onClick={() => setSel(e.a)}><path d={`M${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`} fill="none" markerEnd="url(#pd-wfa)" /><text x={(sx + ex) / 4 + mx / 2} y={(sy + ey) / 4 + my / 2 + 4} textAnchor="middle">{e.a.name}</text></g> })}
        {statuses.map(s => <g key={s.id} transform={`translate(${pos[s.id].x} ${pos[s.id].y})`} className="pd-wf-state"><rect width="150" height="44" rx="22" style={{ stroke: s.color }} /><circle cx="20" cy="22" r="6" fill={s.color} /><text x="82" y="27" textAnchor="middle">{s.name}</text></g>)}
      </svg>
    </div>
    <div className="pd-grid2">
      <div className="pd-card"><div className="pd-card-h">Transitions</div><table className="pd-mini"><tbody>{edges.map((e, i) => <tr key={i} className={sel?.id === e.a.id ? 'sel' : ''} onClick={() => setSel(e.a)}><td>{statusOpt(type, e.f).name}</td><td>→</td><td>{statusOpt(type, e.t).name}</td><td><b>{e.a.name}</b></td></tr>)}</tbody></table></div>
      <div className="pd-card"><div className="pd-card-h">Action {sel ? '“' + sel.name + '”' : ''}</div>{sel ? <table className="pd-kv"><tbody>
        <tr><th>Action ID</th><td><code className="pd-code">{sel.id}</code></td></tr><tr><th>Target status</th><td>{statusOpt(type, sel.to).name}</td></tr>
        <tr><th>Required fields</th><td>{sel.requires?.join(', ') || '—'}</td></tr><tr><th>Cleared fields</th><td>{sel.clears?.join(', ') || '—'}</td></tr>
        <tr><th>Conditions</th><td>{sel.id === 'approve' ? 'HasRole(project_safety_manager) for ASIL C/D · AllApprovalsApproved' : sel.id === 'resolve' ? 'LinkedWorkItemsStatus (children done)' : 'None'}</td></tr>
        <tr><th>Functions</th><td>{sel.id === 'approve' ? 'SetFieldToCurrentUser(approvedBy) · ' : ''}{sel.requires ? 'SetResolution' : 'None'}</td></tr>
        <tr><th>Electronic signature</th><td><Toggle on={!!sel.signature && st.db.settings.esign} disabled={!sel.signature || !st.me.admin} onChange={v => st.act(d => { d.settings.esign = v }, v ? 'E-signature required for approval' : 'E-signature disabled')} label={sel.signature ? 'Required to execute this action' : 'Not configured'} /></td></tr>
      </tbody></table> : <div className="pd-muted">Click a transition in the diagram.</div>}</div>
    </div></>
}
function LinkRolesAdmin() {
  return <><H sub="Link roles and the rules that restrict which Work Item types may be linked (workitem-link-role-enum.xml).">Link Roles</H>
    <table className="pd-table"><thead><tr><th>ID</th><th>Name</th><th>Opposite name</th><th>Rules (from → to)</th><th>Description</th></tr></thead><tbody>{LINK_ROLES.map(r => <tr key={r.id}><td><code className="pd-code">{r.id}</code></td><td>{r.name}{r.parent && <span className="pd-tag light">parent</span>}</td><td>{r.opposite}</td><td className="pd-small">{r.sameType ? 'same type only' : r.rules.length ? r.rules.map((x, i) => <div key={i}>{x.from.map(f => typeDef(f).name).join(', ')} → {x.to.length ? x.to.map(t => typeDef(t).name).join(', ') : 'any'}</div>) : 'any'}</td><td className="pd-small">{r.description}</td></tr>)}</tbody></table></>
}
function FormConfigAdmin() {
  const [t, setT] = useState('systemrequirement')
  const fields = ['title', 'description', 'type', 'status', 'severity', 'priority', 'assignee', 'author', 'created', 'updated', 'dueDate', 'plannedIn', ...(t === 'risk' ? ['severityRating', 'occurrenceRating', 'detectionRating', 'rpn'] : ['asil', 'verificationMethod', 'component']), 'linkedWorkItems', 'linkedOslcResources', 'approvals', 'attachments', 'hyperlinks', 'comments']
  return <><H sub="Layout of the Work Item form per type. Drag fields to reorder (simulated).">Form Configuration</H>
    <Field label="Type"><select value={t} onChange={e => setT(e.target.value)}>{TYPES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <pre className="pd-xml">{`<form-layout>\n  <header>\n    <field id="title"/>\n  </header>\n  <section title="Description">\n    <field id="description"/>\n  </section>\n  <section title="Properties" columns="2">\n${fields.slice(2, 12).map(f => `    <field id="${f}"/>`).join('\n')}\n  </section>\n  <section title="Custom Fields" columns="2">\n${fields.slice(12, -5).map(f => `    <field id="${f}"/>`).join('\n')}\n  </section>\n${fields.slice(-5).map(f => `  <extension id="${f}"/>`).join('\n')}\n</form-layout>`}</pre></>
}
function DocTypesAdmin() {
  return <><H sub="Document types define which Work Item types can be created in a LiveDoc and the document workflow.">Document Types &amp; Workflow</H>
    <table className="pd-table"><thead><tr><th>Document type</th><th>Allowed Work Item types</th><th>Default type</th></tr></thead><tbody>
      <tr><td>Requirements Specification</td><td>System Requirement, Software Requirement, Change Request</td><td>System Requirement</td></tr><tr><td>Test Specification</td><td>System Test Case, Software Test Case, Test Case</td><td>System Test Case</td></tr><tr><td>Risk Specification (FMEA)</td><td>Risk, Task</td><td>Risk</td></tr><tr><td>Generic</td><td>all</td><td>—</td></tr></tbody></table>
    <h3>Document workflow</h3>
    <div className="pd-wfline big">{DOC_STATUS.map(s => <span key={s.id} className="pd-wfstep"><Dot c={s.color} />{s.name}</span>)}</div>
    <table className="pd-mini"><tbody>{DOC_WORKFLOW.map(a => <tr key={a.id}><td><b>{a.name}</b></td><td>{a.from.map(f => DOC_STATUS.find(s => s.id === f)?.name).join(', ')} → {DOC_STATUS.find(s => s.id === a.to)?.name}</td><td>{a.signature ? 'requires signatures of all reviewers' : ''}</td></tr>)}</tbody></table></>
}
function RoundTripAdmin() {
  return <><H sub="Templates used for Microsoft Word and Excel round-trip and import.">Word / Excel Round-trip</H>
    <table className="pd-table"><thead><tr><th>Template</th><th>Kind</th><th>Description</th></tr></thead><tbody><tr><td>OEM Review (Word)</td><td>Word round-trip</td><td>Editable description, comments enabled, protected IDs</td></tr><tr><td>Requirements Excel</td><td>Excel round-trip</td><td>ID, Title, Description, Status, ASIL, Verification Method</td></tr><tr><td>Test Execution Sheet</td><td>Excel (offline test execution)</td><td>Steps, expected/actual results, verdict</td></tr><tr><td>DFMEA Worksheet</td><td>Excel export</td><td>AIAG-VDA FMEA form layout</td></tr></tbody></table></>
}
function TestAdmin() {
  return <><H sub="Test Run templates, types and result settings.">Test Run Templates &amp; Types</H>
    <table className="pd-table"><thead><tr><th>Template</th><th>Type</th><th>Test Case selection</th><th>Signature</th></tr></thead><tbody><tr><td>Manual System Test</td><td>Manual</td><td>Query: type:systemtestcase AND NOT status:draft</td><td>requiresSignatureForTestCaseExecution = true</td></tr><tr><td>Regression</td><td>Manual</td><td>Manual selection</td><td>true</td></tr><tr><td>Automated SIL (Jenkins)</td><td>Automated</td><td>Imported from JUnit/xUnit</td><td>—</td></tr></tbody></table>
    <h3>Test Run types (testrun-type-enum.xml)</h3><pre className="pd-xml">{`<option id="manual" name="Manual" requiresSignatureForTestCaseExecution="true"/>\n<option id="automated" name="Automated"/>`}</pre></>
}
function NotificationsAdmin() {
  const rows = [['Work Item created', 'assignee, watchers'], ['Work Item status changed', 'author, assignee, watchers'], ['Comment added / @mention', 'mentioned users, watchers'], ['Approval requested', 'approvers'], ['Document workflow changed', 'document watchers, signers'], ['Test Run finished', 'author, project_admin'], ['Suspect link created', 'assignee of downstream item']]
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(rows.map(r => [r[0], true])))
  return <><H sub="Notification targets for e-mail and collaboration notifications.">Notifications</H><table className="pd-table"><thead><tr><th>Event</th><th>Recipients</th><th>Enabled</th></tr></thead><tbody>{rows.map(r => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td><Toggle on={on[r[0]]} onChange={v => setOn(o => ({ ...o, [r[0]]: v }))} /></td></tr>)}</tbody></table></>
}

function CopilotAdmin() {
  const st = useStore()
  const s = st.db.settings
  const set = (patch: Partial<typeof s>, msg: string) => st.act(d => { d.settings = { ...d.settings, ...patch } }, msg)
  const [cases, setCases] = useState<Record<string, boolean>>({ 'Requirement quality check (Content Validation)': true, 'Similarity Analysis (duplicates)': true, 'Consistency Check of linked items': true, 'Test Case generation': true, 'Summaries of Documents and discussions': true, 'Polarion Help AI Assistant': true })
  return <><H sub="AI features of Polarion. Requires a Polarion Hybrid SaaS subscription and a Polarion Copilot user license.">Polarion Copilot</H>
    <table className="pd-kv pd-admin-kv"><tbody>
      <tr><th>Enable AI features</th><td><Toggle on={s.copilot} disabled={!st.me.admin} onChange={v => set({ copilot: v }, v ? 'Polarion Copilot enabled' : 'Polarion Copilot disabled')} /> <code className="pd-code">com.siemens.polarion.copilot.enabled={String(s.copilot)}</code></td></tr>
      <tr><th>LLM service</th><td><select disabled={!st.me.admin}><option>Siemens-hosted LLM (Hybrid SaaS)</option><option>Customer Azure OpenAI (allow-listed domain)</option></select></td></tr>
      <tr><th>Validation standard</th><td><select value={s.validation} disabled={!st.me.admin} onChange={e => set({ validation: e.target.value }, 'Validation standard changed')}><option>INCOSE Guide to Writing Requirements</option><option>ISO/IEC/IEEE 29148</option><option>EARS (Easy Approach to Requirements Syntax)</option></select></td></tr>
      <tr><th>Data protection</th><td className="pd-small">Only the selected Work Item content and its linked items are sent to the LLM. Responses are not used for model training. AI-generated content must be reviewed before use.</td></tr>
    </tbody></table>
    <h3>Use cases</h3>{Object.entries(cases).map(([k, v]) => <div key={k} className="pd-row pd-pad-y"><Toggle on={v} onChange={x => setCases(c => ({ ...c, [k]: x }))} label={k} /></div>)}
    <div className="pd-pad-t"><Btn icon="ai" onClick={() => st.askCopilot('What can Polarion Copilot do in this project?', 'help')}>Try Copilot</Btn></div></>
}

const MCP_TOOLS: { name: string; cat: string; args: string; desc: string }[] = [
  { name: 'health_check', cat: 'General', args: '{}', desc: 'Checks whether the MCP server can reach Polarion.' },
  { name: 'get_current_user', cat: 'General', args: '{}', desc: 'User of the current MCP connection.' },
  { name: 'get_projects', cat: 'Projects', args: '{\n  "page_size": 10\n}', desc: 'Projects visible to the current user.' },
  { name: 'get_workitems', cat: 'Work Items', args: '{\n  "project_id": "drivepilot",\n  "query": "type:issue AND NOT status:(done OR verified)",\n  "fields": ["title", "status", "severity"]\n}', desc: 'Searches Work Items with a Lucene query.' },
  { name: 'get_workitem', cat: 'Work Items', args: '{\n  "project_id": "drivepilot",\n  "workitem_id": "DP-107"\n}', desc: 'Gets one Work Item.' },
  { name: 'get_workitem_actions', cat: 'Work Items', args: '{\n  "project_id": "drivepilot",\n  "workitem_id": "DP-805"\n}', desc: 'Workflow actions available in the current state.' },
  { name: 'transition_workitem_status', cat: 'Work Items', args: '{\n  "project_id": "drivepilot",\n  "workitem_id": "DP-805",\n  "action_id": "start_progress"\n}', desc: 'Executes a native workflow action (the only way to change status).' },
  { name: 'create_workitem', cat: 'Work Items', args: '{\n  "project_id": "drivepilot",\n  "type_name": "issue",\n  "title": "Cluster shows wrong time gap icon",\n  "severity": "minor"\n}', desc: 'Creates a Work Item.' },
  { name: 'create_workitem_comment', cat: 'Work Item Comments', args: '{\n  "project_id": "drivepilot",\n  "workitem_id": "DP-802",\n  "text": "Root cause analysis started by the AI agent."\n}', desc: 'Adds a comment.' },
  { name: 'get_documents', cat: 'Documents', args: '{\n  "project_id": "drivepilot",\n  "space_id": "Requirements"\n}', desc: 'Lists LiveDoc documents of a space.' },
  { name: 'get_testruns', cat: 'Test Runs', args: '{\n  "project_id": "drivepilot"\n}', desc: 'Lists Test Runs.' },
  { name: 'get_test_records', cat: 'Test Records', args: '{\n  "project_id": "drivepilot",\n  "testrun_id": "DP-SYS-1208"\n}', desc: 'Test records of a Test Run.' },
  { name: 'get_plans', cat: 'Plans', args: '{\n  "project_id": "drivepilot"\n}', desc: 'Lists plans with progress.' },
  { name: 'get_linked_workitems', cat: 'Links', args: '{\n  "project_id": "drivepilot",\n  "workitem_id": "DP-111"\n}', desc: 'Linked Work Items with roles.' },
]
function McpAdmin() {
  const st = useStore()
  const { db } = st
  const [tool, setTool] = useState(MCP_TOOLS[3])
  const [args, setArgs] = useState(MCP_TOOLS[3].args)
  const [out, setOut] = useState('')
  const [log, setLog] = useState<{ t: string; tool: string; ok: boolean }[]>([])
  const run = () => {
    let a: Record<string, unknown> = {}
    try { a = JSON.parse(args || '{}') } catch { setOut(JSON.stringify({ error: 'Invalid JSON arguments' }, null, 2)); return }
    if (!db.settings.mcp) { setOut(JSON.stringify({ error: 'MCP server is disabled (com.siemens.polarion.mcp.enabled=false)' }, null, 2)); return }
    const pid = String(a.project_id || 'drivepilot'), wid = String(a.workitem_id || '')
    const brief = (w: typeof db.items[string]) => ({ id: w.id, title: w.title, type: w.type, status: w.status, severity: w.severity, assignee: w.assignee[0] })
    let res: unknown
    switch (tool.name) {
      case 'health_check': res = { status: 'OK', message: 'Polarion is reachable', timestamp: new Date().toISOString() }; break
      case 'get_current_user': res = { id: st.me.id, name: st.me.name, email: st.me.email }; break
      case 'get_projects': res = { total_count: db.projects.length, truncated: false, items: db.projects.map(p => ({ id: p.id, name: p.name })) }; break
      case 'get_workitems': { const list = runQuery(Object.values(db.items).filter(w => w.project === pid), String(a.query || ''), { links: db.links, items: db.items, docOf: () => undefined }); res = { total_count: list.length, truncated: list.length > 25, items: list.slice(0, 25).map(brief) }; break }
      case 'get_workitem': { const w = db.items[wid]; res = w ? { ...brief(w), description: w.description.replace(/<[^>]+>/g, ''), custom: w.custom } : { error: `Work Item ${wid} not found` }; break }
      case 'get_workitem_actions': { const w = db.items[wid]; res = w ? { total_count: actionsFor(w.type, w.status).length, items: actionsFor(w.type, w.status).map(x => ({ id: x.id, native_action_id: x.id, name: x.name, target_status: x.to, available: st.canEdit, required_fields: x.requires || [], cleared_fields: x.clears || [], signature_required: !!x.signature && db.settings.esign })) } : { error: 'not found' }; break }
      case 'transition_workitem_status': { const w = db.items[wid]; const act = w && actionsFor(w.type, w.status).find(x => x.id === a.action_id); if (!w || !act) { res = { error: `Action ${String(a.action_id)} is not available for ${wid} in status ${w ? w.status : '?'}` }; break } if (act.signature && db.settings.esign) { res = { error: 'Action requires an electronic signature and cannot be executed by an agent.' }; break } st.act(d => ops.runAction(d, d.me, wid, act.id, act.requires?.includes('resolution') ? { resolution: 'Done' } : {}), `MCP agent: ${wid} → ${act.to}`); res = { id: wid, previous_status: w.status, status: act.to, action: act.name }; break }
      case 'create_workitem': { let id = ''; st.act(d => { id = ops.createItem(d, d.me, pid, { type: (String(a.type_name || 'task')) as 'task', title: String(a.title || 'Untitled'), severity: a.severity ? String(a.severity) : undefined }) }, 'MCP agent created a Work Item'); res = { id, title: a.title, type: a.type_name, status: 'open' }; break }
      case 'create_workitem_comment': st.act(d => ops.addComment(d, d.me, wid, String(a.text || '')), 'MCP agent added a comment'); res = { workitem_id: wid, created: true }; break
      case 'get_documents': res = { items: Object.values(db.docs).filter(d => d.project === pid && (!a.space_id || d.space === a.space_id)).map(d => ({ space: d.space, title: d.title, status: d.status, workitems: d.blocks.filter(b => b.kind === 'wi').length })) }; break
      case 'get_testruns': res = { items: Object.values(db.runs).filter(r => r.project === pid).map(r => ({ id: r.id, title: r.title, status: r.status, records: r.records.length })) }; break
      case 'get_test_records': { const r = db.runs[String(a.testrun_id)]; res = r ? { total_count: r.records.length, items: r.records.map(x => ({ test_case: x.tc, result: x.result, executed_by: x.by || null, defect: x.defect || null })) } : { error: 'not found' }; break }
      case 'get_plans': res = { items: Object.values(db.plans).filter(p => p.project === pid).map(p => ({ id: p.id, name: p.name, start: p.start, due: p.due, items: p.items.length })) }; break
      case 'get_linked_workitems': res = { items: db.links.filter(l => l.from === wid || l.to === wid).map(l => ({ role: l.role, direction: l.from === wid ? 'outgoing' : 'incoming', workitem: l.from === wid ? l.to : l.from, suspect: !!l.suspect })) }; break
      default: res = {}
    }
    const ok = !(res && typeof res === 'object' && 'error' in (res as object))
    setOut(JSON.stringify(res, null, 2))
    setLog(l => [{ t: new Date().toLocaleTimeString('en-US'), tool: tool.name, ok }, ...l].slice(0, 8))
  }
  const cats = [...new Set(MCP_TOOLS.map(t => t.cat))]
  return <><H sub="The Polarion MCP Server lets AI agents (MCP clients) read and update Polarion data using the permissions of the authenticated user. Delete and administrative tools are disabled for safety.">MCP Server &amp; REST API</H>
    <div className="pd-grid2">
      <div className="pd-card"><div className="pd-card-h">Server configuration (polarion.properties)</div>
        <div className="pd-row pd-pad-y"><Toggle on={db.settings.mcp} disabled={!st.me.admin} onChange={v => st.act(d => { d.settings.mcp = v }, v ? 'MCP server enabled' : 'MCP server disabled')} label="MCP server" /><Toggle on={db.settings.rest} disabled={!st.me.admin} onChange={v => st.act(d => { d.settings.rest = v }, v ? 'REST API enabled' : 'REST API disabled')} label="REST API" /></div>
        <pre className="pd-xml">{`com.siemens.polarion.mcp.enabled=${db.settings.mcp}\ncom.siemens.polarion.rest.enabled=${db.settings.rest}\ncom.siemens.polarion.rest.security.restApiToken.enabled=true\ncom.siemens.polarion.rest.swaggerUi.enabled=true\ncom.siemens.polarion.rest.maxPageSize=1000`}</pre>
        <Field label="MCP endpoint"><code className="pd-code">https://polarion.drivepilot.example/polarion/mcp/</code></Field>
        <Field label="REST API"><code className="pd-code">https://polarion.drivepilot.example/polarion/rest/v1</code></Field>
        <Field label="Client configuration"><pre className="pd-xml">{`{\n  "mcpServers": {\n    "polarion": {\n      "url": "https://polarion.drivepilot.example/polarion/mcp/",\n      "headers": { "Authorization": "Bearer <personal access token>" }\n    }\n  }\n}`}</pre></Field>
      </div>
      <div className="pd-card"><div className="pd-card-h">Tool categories</div>{cats.map(c => <div key={c} className="pd-mcpcat"><b>{c}</b>{MCP_TOOLS.filter(t => t.cat === c).map(t => <button type="button" key={t.name} className={'pd-mcptool' + (tool.name === t.name ? ' on' : '')} onClick={() => { setTool(t); setArgs(t.args); setOut('') }}>{t.name}</button>)}</div>)}
        <div className="pd-muted pd-small pd-pad-t">Also available: Work Item Attachments, Document Comments, Wiki Pages, Test Steps, Enumerations and Fields, Revisions, Collections, Jobs.</div></div>
    </div>
    <div className="pd-card pd-pad-t"><div className="pd-card-h">MCP Inspector – call a tool as {st.me.name}</div>
      <div className="pd-mcp">
        <div><div className="pd-row"><b><code className="pd-code">{tool.name}</code></b><span className="pd-muted pd-small">{tool.desc}</span></div><textarea className="pd-mcp-args" rows={9} value={args} onChange={e => setArgs(e.target.value)} spellCheck={false} /><div className="pd-row"><Btn kind="primary" icon="play" onClick={run}>Call tool</Btn>{tool.name.startsWith('transition') || tool.name.startsWith('create') ? <span className="pd-tag warn">changes data</span> : <span className="pd-tag light">read-only</span>}</div>
          <div className="pd-mcplog">{log.map((l, i) => <div key={i}><span className={l.ok ? 'pd-ok' : 'pd-no'}>{l.ok ? '✓' : '✗'}</span> {l.t} · {l.tool}</div>)}</div></div>
        <pre className="pd-mcp-out">{out || '// Result appears here'}</pre>
      </div></div>
    <div className="pd-card pd-pad-t"><div className="pd-card-h">Personal Access Tokens</div><table className="pd-mini"><tbody><tr><td><I n="key" /> claude-desktop-agent</td><td className="pd-muted">expires Mar 31, 2027</td><td>scope: user permissions</td></tr><tr><td><I n="key" /> jenkins-ci</td><td className="pd-muted">expires Dec 31, 2026</td><td>scope: user permissions</td></tr></tbody></table></div></>
}

function IntegrationsAdmin() {
  const st = useStore()
  const list: { id: string; name: string; desc: string; detail: string }[] = [
    { id: 'teamcenter', name: 'Teamcenter (Linked Data / OSLC)', desc: 'Trace requirements to parts, BOM lines and specifications in Teamcenter / Active Workspace. Publish Documents to Teamcenter.', detail: 'tc.drivepilot.example · 6 linked objects' },
    { id: 'jira', name: 'Atlassian Jira Connector', desc: 'Bidirectional synchronization of Issues with the supplier\'s Jira project.', detail: 'Sync pair: DP Issues ↔ SUP-ADAS · every 15 min' },
    { id: 'ado', name: 'Microsoft Azure DevOps Connector', desc: 'Synchronize Work Items with Azure Boards.', detail: 'Not configured' },
    { id: 'simulink', name: 'Polarion Connector for MATLAB Simulink', desc: 'Link Simulink model blocks and test harnesses to requirements; run Simulink Test from Polarion.', detail: 'ACC_Controller.slx · 14 linked blocks' },
    { id: 'rhapsody', name: 'Polarion Connector for IBM Rhapsody', desc: 'Trace SysML model elements to Polarion Work Items.', detail: 'Not configured' },
    { id: 'reqif', name: 'ReqIF / IBM DOORS', desc: 'Exchange requirements with OEMs via ReqIF round-trip; DOORS connector.', detail: 'Last import: OEM_Stakeholder_Reqs_v3.2.reqifz' },
    { id: 'jenkins', name: 'Jenkins', desc: 'Trigger pipelines, trace build results and import automated test results.', detail: 'Job drivepilot-main · 5 builds' },
    { id: 'gitlab', name: 'GitLab / GitHub', desc: 'Link commits and merge requests to Work Items; create merge requests from Polarion.', detail: 'drivepilot/ecu-sw · 6 linked revisions' },
    { id: 'oslc', name: 'OSLC Provider', desc: 'Expose Work Items as OSLC RM/QM resources to other lifecycle tools.', detail: 'Service provider catalog enabled' },
    { id: 'salesforce', name: 'Polarion Connector for Salesforce', desc: 'Synchronize customer cases with Polarion Issues.', detail: 'Not configured' },
  ]
  return <><H sub="Connectors and integrations to the engineering tool chain.">Integrations</H>
    <div className="pd-intgrid">{list.map(x => <div key={x.id} className={'pd-int' + (st.db.integrations[x.id] ? ' on' : '')}><div className="pd-int-h"><I n="plug" /><b>{x.name}</b><span className="pd-flex" /><Toggle on={!!st.db.integrations[x.id]} disabled={!st.me.admin} onChange={v => st.act(d => { d.integrations[x.id] = v }, `${x.name} ${v ? 'enabled' : 'disabled'}`)} /></div><p>{x.desc}</p><div className="pd-muted pd-small">{st.db.integrations[x.id] ? x.detail : 'Disabled'}</div></div>)}</div></>
}
function ScriptingAdmin() {
  return <><H sub="Workflow functions, conditions and save hooks written in JavaScript (Polarion scripting).">Scripting</H>
    <table className="pd-table"><thead><tr><th>Script</th><th>Kind</th><th>Used in</th></tr></thead><tbody><tr><td>require-safety-approval.js</td><td>Workflow condition</td><td>System Requirement → Approve</td></tr><tr><td>propagate-asil.js</td><td>Save hook</td><td>Software Requirement</td></tr><tr><td>nightly-coverage-report.js</td><td>Scheduled script</td><td>Every day 02:00</td></tr></tbody></table>
    <pre className="pd-xml">{`// require-safety-approval.js – workflow condition
var wi = workItem;
var asil = wi.getValue("asil");
if (asil && (asil.getId() == "ASIL_C" || asil.getId() == "ASIL_D")) {
  var approvals = wi.getApprovals();
  var ok = false;
  for (var i = 0; i < approvals.size(); i++) {
    var a = approvals.get(i);
    if (a.getUser().getId() == "srossi" && a.getStatus().getId() == "approved") ok = true;
  }
  if (!ok) { failMessage = "ASIL C/D requirements need the approval of the Functional Safety Manager."; }
  ok;
} else { true; }`}</pre></>
}
function LicensesAdmin() {
  const { db } = useStore()
  const lic = [['ALM', 10], ['REQ', 15], ['QA', 10], ['PRO', 25], ['Reviewer', 50], ['Copilot', 10], ['VARIANTS', 5]] as const
  return <><H sub="License usage statistics (named and concurrent users).">License Management</H>
    <table className="pd-table"><thead><tr><th>License</th><th>Assigned</th><th style={{ width: 300 }}>Usage</th></tr></thead><tbody>{lic.map(([n, t]) => { const used = n === 'Copilot' ? 4 : n === 'VARIANTS' ? 2 : db.users.filter(u => u.license === n).length + (n === 'PRO' ? 11 : n === 'Reviewer' ? 9 : 3); return <tr key={n}><td><b>{n}</b></td><td>{used} / {t}</td><td><Progress parts={[{ v: used, c: used / t > 0.85 ? '#C75300' : '#007993', label: 'used' }, { v: t - used, c: '#E5E7EA', label: 'free' }]} height={10} /></td></tr> })}</tbody></table>
    <p className="pd-muted pd-small">License server: SALT (Siemens) · <code className="pd-code">com.siemens.polarion.license.salt.enabled=true</code></p></>
}
const PROPS: [string, string, string][] = [
  ['base.url', 'https://polarion.drivepilot.example', 'Public URL of the server'],
  ['repo', 'http://localhost/repo', 'Subversion repository URL'],
  ['com.siemens.polarion.copilot.enabled', 'true', 'Enables the AI features (since 2512)'],
  ['com.siemens.polarion.mcp.enabled', 'true', 'Enables the MCP server endpoint /polarion/mcp/'],
  ['com.siemens.polarion.rest.enabled', 'true', 'Enables the REST API'],
  ['com.siemens.polarion.rest.security.restApiToken.enabled', 'true', 'Allows personal access tokens for REST'],
  ['com.siemens.polarion.rest.swaggerUi.enabled', 'true', 'Swagger UI for the REST API'],
  ['com.siemens.polarion.collaborationNotifications.enabled', 'true', 'Shows who else is editing a LiveDoc'],
  ['com.siemens.polarion.dle.comparison.enableFragmentComparison', 'true', 'Enhanced document comparison'],
  ['com.siemens.polarion.license.salt.enabled', 'true', 'Use the SALT license server'],
  ['com.siemens.polarion.scripting.enabled', 'true', 'Enables server-side scripting'],
  ['com.siemens.polarion.attachments.externalStorage.type', 'fileSystem', 'External attachment storage (fileSystem, s3, azure, gcs)'],
  ['com.siemens.polarion.passwordValidation.minLength', '12', 'Minimum password length'],
  ['com.polarion.platform.sql.statementTimeoutSecs', '600', 'PostgreSQL statement timeout'],
  ['com.polarion.platform.sql.maxBaselineSchemasKept', '10', 'Baseline schemas kept in the SQL database'],
  ['com.polarion.ui.documentCompare.workItemsLimit', '5000', 'Maximum Work Items in a document comparison'],
  ['com.polarion.ui.bulkEditBatchSize', '100', 'Batch size for bulk edit'],
  ['com.polarion.showOutlineNumberBeforeTitle', 'true', 'Outline numbers in Work Item titles'],
  ['com.polarion.tracker.allowLinkingWorkItemByOutlineNumber', 'true', 'Link Work Items by outline number'],
  ['com.polarion.variants.solverType', 'default', 'Solver used by Polarion VARIANTS'],
  ['com.polarion.durationHoursPerDay', '8', 'Hours per working day'],
  ['com.polarion.enableWiki', 'false', 'Classic wiki for new projects'],
]
function PropertiesAdmin() {
  const [q, setQ] = useState('')
  const list = useMemo(() => PROPS.filter(p => (p[0] + p[2]).toLowerCase().includes(q.toLowerCase())), [q])
  return <><H sub="Server configuration properties (polarion.properties). Values shown are for the demo server.">Configuration Properties</H>
    <input className="pd-in" placeholder="Filter properties" value={q} onChange={e => setQ(e.target.value)} />
    <table className="pd-table pd-pad-t"><thead><tr><th>Property</th><th style={{ width: 230 }}>Value</th><th>Description</th></tr></thead><tbody>{list.map(p => <tr key={p[0]}><td><code className="pd-code">{p[0]}</code></td><td><code className="pd-code">{p[1]}</code></td><td className="pd-small">{p[2]}</td></tr>)}</tbody></table></>
}
function TemplatesAdmin() {
  const st = useStore()
  const tpls = [['V-Model (ISO 26262 / ASPICE)', 'System/Software requirements, tests, risks, V-model workflows'], ['Agile (Scrum)', 'Epics, user stories, sprints, boards'], ['Medical Device (IEC 62304 / ISO 14971)', 'Design inputs/outputs, hazards, risk controls'], ['Aerospace (DO-178C)', 'HLR/LLR, verification, PRs'], ['Library', 'Reusable requirements and test specifications']]
  return <><H sub="Project templates used when creating new projects.">Project Templates</H>
    <table className="pd-table"><thead><tr><th>Template</th><th>Content</th><th /></tr></thead><tbody>{tpls.map(t => <tr key={t[0]}><td><b>{t[0]}</b></td><td className="pd-small">{t[1]}</td><td><Btn small disabled={!st.me.admin} onClick={() => { const n = window.prompt('Name of the new project', 'Parking Assist'); if (n) st.act(d => { const pre = n.split(/\s+/).map(x => x[0]).join('').toUpperCase().slice(0, 3) || 'NP'; d.projects.push({ id: n.toLowerCase().replace(/\W+/g, ''), name: n, group: ['Automotive', 'ADAS'], prefix: pre, lead: d.me, color: '#8E44AD', template: t[0], description: 'New project created from template ' + t[0] }); d.counters[pre] = 0 }, `Project “${n}” created from template ${t[0]}`) }}>Create Project</Btn></td></tr>)}</tbody></table></>
}

