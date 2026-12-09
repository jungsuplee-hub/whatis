// Polarion 2612 demo – data model, project configuration and query engine.
// Work item types, enumerations, link roles and workflows mirror the
// out-of-the-box V-Model project template shipped with Polarion 2612.

export type TypeId =
  | 'systemrequirement' | 'systemtestcase' | 'softwarerequirement' | 'softwaretestcase'
  | 'risk' | 'workpackage' | 'task' | 'changerequest' | 'issue' | 'testcase' | 'unittestcase'

export interface EnumOpt { id: string; name: string; color: string; description?: string }
export interface TypeDef extends EnumOpt { glyph: 'spec' | 'test' | 'risk' | 'wp' | 'task' | 'cr' | 'bug' | 'unit' }

export const TYPES: TypeDef[] = [
  { id: 'systemrequirement', name: 'System Requirement', color: '#844883', glyph: 'spec', description: 'A functional or behavioral requirement to be fulfilled.' },
  { id: 'systemtestcase', name: 'System Test Case', color: '#9A6B99', glyph: 'test', description: 'A description of what needs to be tested.' },
  { id: 'softwarerequirement', name: 'Software Requirement', color: '#497596', glyph: 'spec', description: 'A software requirement to be fulfilled.' },
  { id: 'softwaretestcase', name: 'Software Test Case', color: '#6E94B0', glyph: 'test', description: 'A description of what needs to be tested.' },
  { id: 'risk', name: 'Risk', color: '#A30000', glyph: 'risk', description: 'A specification of a possible negative event.' },
  { id: 'workpackage', name: 'Work Package', color: '#B8A92E', glyph: 'wp', description: 'A set of actions that need to be taken to fulfill a goal.' },
  { id: 'task', name: 'Task', color: '#7D878B', glyph: 'task', description: 'A task that needs to be done.' },
  { id: 'changerequest', name: 'Change Request', color: '#4F9A55', glyph: 'cr', description: 'A request for change of appearance of functionality.' },
  { id: 'issue', name: 'Issue', color: '#B05A5E', glyph: 'bug', description: 'An issue that needs to be fixed.' },
  { id: 'testcase', name: 'Test Case', color: '#8E9131', glyph: 'test', description: 'A description of what needs to be tested.' },
  { id: 'unittestcase', name: 'Unit Test Case', color: '#8A8C99', glyph: 'unit', description: 'A description of what needs to be tested.' },
]
export const typeDef = (t: string): TypeDef => TYPES.find(x => x.id === t) || TYPES[6]
export const isReq = (t: string) => t === 'systemrequirement' || t === 'softwarerequirement'
export const isTest = (t: string) => t === 'systemtestcase' || t === 'softwaretestcase' || t === 'testcase' || t === 'unittestcase'

export const REQ_STATUS: EnumOpt[] = [
  { id: 'draft', name: 'Draft', color: '#2980B9' },
  { id: 'reviewed', name: 'Reviewed', color: '#9B59B6' },
  { id: 'approved', name: 'Approved', color: '#2ECC71' },
  { id: 'rejected', name: 'Rejected', color: '#7F8C8D' },
]
export const GEN_STATUS: EnumOpt[] = [
  { id: 'open', name: 'Open', color: '#2980B9' },
  { id: 'inprogress', name: 'In Progress', color: '#3498DB' },
  { id: 'reopened', name: 'Reopened', color: '#F1C40F' },
  { id: 'done', name: 'Done', color: '#2ECC71' },
  { id: 'verified', name: 'Verified', color: '#95A5A6' },
  { id: 'rejected', name: 'Rejected', color: '#7F8C8D' },
]
export const statusesFor = (t: string) => (isReq(t) ? REQ_STATUS : GEN_STATUS)
export const statusOpt = (t: string, s: string): EnumOpt =>
  statusesFor(t).find(x => x.id === s) || [...REQ_STATUS, ...GEN_STATUS].find(x => x.id === s) || { id: s, name: s, color: '#999' }

export const REQ_SEVERITY: EnumOpt[] = [
  { id: 'must_have', name: 'Must Have', color: '#E74C3C' },
  { id: 'should_have', name: 'Should Have', color: '#000000' },
  { id: 'nice_to_have', name: 'Nice to Have', color: '#2ECC71' },
  { id: 'will_not_have', name: 'Will not Have', color: '#95A5A6' },
]
export const GEN_SEVERITY: EnumOpt[] = [
  { id: 'blocker', name: 'Blocker', color: '#E74C3C' },
  { id: 'critical', name: 'Critical', color: '#C0392B' },
  { id: 'major', name: 'Major', color: '#D35400' },
  { id: 'normal', name: 'Normal', color: '#000000' },
  { id: 'minor', name: 'Minor', color: '#F39C12' },
  { id: 'trivial', name: 'Trivial', color: '#F1C40F' },
]
export const severitiesFor = (t: string) => (isReq(t) ? REQ_SEVERITY : GEN_SEVERITY)
export const severityOpt = (t: string, s: string): EnumOpt =>
  severitiesFor(t).find(x => x.id === s) || [...REQ_SEVERITY, ...GEN_SEVERITY].find(x => x.id === s) || { id: s, name: s || '—', color: '#999' }

export const PRIORITY: EnumOpt[] = [
  { id: 'highest', name: 'Highest', color: '#C0392B' },
  { id: 'high', name: 'High', color: '#E67E22' },
  { id: 'medium', name: 'Medium', color: '#7F8C8D' },
  { id: 'low', name: 'Low', color: '#27AE60' },
  { id: 'lowest', name: 'Lowest', color: '#2ECC71' },
]

export const RESOLUTIONS = ['Done', 'Invalid', 'Duplicate', 'Won\'t Fix', 'Obsolete', 'Works as designed']
export const ASIL = ['QM', 'ASIL A', 'ASIL B', 'ASIL C', 'ASIL D']
export const VERIFICATION = ['Test', 'Analysis', 'Inspection', 'Demonstration']
export const COMPONENTS = ['ACC', 'LKA', 'AEB', 'DMS', 'HMI', 'Platform', 'Security']
export const VERSIONS = ['R1.0', 'R1.1', 'R2.0']

export interface LinkRole { id: string; name: string; opposite: string; description: string; rules: { from: string[]; to: string[] }[]; parent?: boolean; sameType?: boolean }
export const LINK_ROLES: LinkRole[] = [
  { id: 'parent', name: 'has parent', opposite: 'is parent of', parent: true, sameType: true, description: 'Parent - child relationship used to structure items of the same type.', rules: [] },
  { id: 'implements', name: 'implements', opposite: 'is implemented by', parent: true, description: 'Used to link implementing Tasks and Issues to Work Packages and also Work Packages and Issues to Requirements.', rules: [{ from: ['task', 'issue'], to: ['workpackage'] }, { from: ['workpackage', 'issue'], to: ['systemrequirement', 'softwarerequirement'] }] },
  { id: 'refines', name: 'refines', opposite: 'is refined by', parent: true, description: 'Links more granular Requirements to their parent Requirements or Change Requests.', rules: [{ from: ['softwarerequirement', 'systemrequirement'], to: ['changerequest', 'systemrequirement', 'softwarerequirement'] }] },
  { id: 'depends_on', name: 'depends on', opposite: 'blocks', description: 'Used to mark a dependency between items.', rules: [{ from: ['risk'], to: ['systemrequirement', 'softwarerequirement'] }, { from: ['issue'], to: ['task', 'issue'] }, { from: ['workpackage'], to: [] }] },
  { id: 'duplicates', name: 'duplicates', opposite: 'is duplicated by', sameType: true, description: 'Marks item that is a duplicate of an existing item of the same type.', rules: [] },
  { id: 'follow_up', name: 'has follow-up', opposite: 'follows', description: 'Marks a follow-up of a done item.', rules: [{ from: ['issue'], to: ['task', 'issue'] }, { from: ['task'], to: ['task', 'issue', 'systemtestcase', 'softwaretestcase', 'testcase', 'unittestcase'] }] },
  { id: 'verifies', name: 'verifies', opposite: 'is verified by', description: 'Used to link verifying Test Cases to Requirements, Work Packages or Issues.', rules: [{ from: ['systemtestcase'], to: ['systemrequirement'] }, { from: ['softwaretestcase', 'unittestcase'], to: ['softwarerequirement'] }, { from: ['testcase'], to: ['workpackage', 'issue'] }] },
  { id: 'assesses', name: 'assesses', opposite: 'is assessed by', description: 'Links Risk items that assess Requirements.', rules: [{ from: ['risk'], to: ['systemrequirement', 'softwarerequirement'] }] },
  { id: 'triggered_by', name: 'is triggered by', opposite: 'triggers', description: 'Used to link an Issue with a Test Case that triggered it.', rules: [{ from: ['issue'], to: ['systemtestcase', 'unittestcase', 'softwaretestcase', 'testcase'] }] },
  { id: 'mitigates', name: 'mitigates', opposite: 'is mitigated by', description: 'Specifies a Task that mitigates a Risk.', rules: [{ from: ['task'], to: ['risk'] }] },
  { id: 'affects', name: 'affects', opposite: 'is affected by', description: 'Indicates that an Issue is affecting a Requirement.', rules: [{ from: ['issue'], to: ['systemrequirement', 'softwarerequirement'] }] },
  { id: 'tracks', name: 'tracks', opposite: 'is tracked by', description: 'Implies a relation between a Change Request and a Requirement.', rules: [{ from: ['changerequest'], to: ['systemrequirement', 'softwarerequirement'] }] },
  { id: 'derived_from', name: 'is derived from', opposite: 'is derived by', description: 'System role that links derived items.', rules: [] },
  { id: 'branched_from', name: 'is branched from', opposite: 'has branch', description: 'System role that links branched items.', rules: [] },
  { id: 'relates_to', name: 'relates to', opposite: 'is related to', description: 'Generic relation type. A more concrete link should be used where possible.', rules: [] },
]
export const roleDef = (r: string) => LINK_ROLES.find(x => x.id === r) || LINK_ROLES[LINK_ROLES.length - 1]
/** Roles that may be used from a work item of the given type (rule-based, like the link role administration). */
export const rolesFrom = (t: string) => LINK_ROLES.filter(r => r.id === 'relates_to' || r.sameType || r.rules.some(x => x.from.includes(t)))
export const targetsAllowed = (role: string, fromType: string, toType: string) => {
  const r = roleDef(role)
  if (r.id === 'relates_to' || r.id === 'derived_from' || r.id === 'branched_from') return true
  if (r.sameType) return fromType === toType
  return r.rules.some(x => x.from.includes(fromType) && (x.to.length === 0 || x.to.includes(toType)))
}

export interface WfAction { id: string; name: string; from: string[]; to: string; requires?: string[]; clears?: string[]; signature?: boolean }
// Requirement workflow – from systemrequirement-workflow.xml (initial-status="draft").
export const REQ_WORKFLOW: WfAction[] = [
  { id: 'review', name: 'Review', from: ['draft'], to: 'reviewed' },
  { id: 'approve', name: 'Approve', from: ['reviewed'], to: 'approved', signature: true },
  { id: 'reject', name: 'Reject', from: ['draft', 'reviewed', 'approved'], to: 'rejected', requires: ['resolution'] },
  { id: 'rework', name: 'Rework', from: ['approved', 'rejected', 'reviewed'], to: 'draft', clears: ['resolution'] },
]
export const GEN_WORKFLOW: WfAction[] = [
  { id: 'start_progress', name: 'Start Progress', from: ['open', 'reopened'], to: 'inprogress' },
  { id: 'resolve', name: 'Mark Done', from: ['inprogress', 'open'], to: 'done', requires: ['resolution'] },
  { id: 'verify', name: 'Verify', from: ['done'], to: 'verified' },
  { id: 'reopen', name: 'Reopen', from: ['done', 'verified', 'rejected'], to: 'reopened', clears: ['resolution'] },
  { id: 'reject', name: 'Reject', from: ['open', 'inprogress', 'reopened'], to: 'rejected', requires: ['resolution'] },
]
export const workflowFor = (t: string) => (isReq(t) ? REQ_WORKFLOW : GEN_WORKFLOW)
export const actionsFor = (t: string, status: string) => workflowFor(t).filter(a => a.from.includes(status))

export const TESTRUN_STATUS: EnumOpt[] = [
  { id: 'open', name: 'Open', color: '#2980B9' },
  { id: 'inProgress', name: 'In Progress', color: '#3498DB' },
  { id: 'reopened', name: 'Reopened', color: '#F1C40F' },
  { id: 'passed', name: 'Passed', color: '#2ECC71' },
  { id: 'failed', name: 'Failed', color: '#E74C3C' },
  { id: 'verifiedPassed', name: 'Verified Passed', color: '#27AE60' },
  { id: 'verifiedFailed', name: 'Verified Failed', color: '#D35400' },
  { id: 'rejected', name: 'Rejected', color: '#7F8C8D' },
]
export const RESULTS: EnumOpt[] = [
  { id: 'passed', name: 'Passed', color: '#2ECC71' },
  { id: 'failed', name: 'Failed', color: '#E74C3C' },
  { id: 'blocked', name: 'Blocked', color: '#F39C12' },
  { id: 'notrun', name: 'Not Tested', color: '#BDC3C7' },
]
export const resultOpt = (r: string) => RESULTS.find(x => x.id === r) || RESULTS[3]

export const DOC_STATUS: EnumOpt[] = [
  { id: 'draft', name: 'Draft', color: '#2980B9' },
  { id: 'inReview', name: 'In Review', color: '#9B59B6' },
  { id: 'approved', name: 'Approved', color: '#2ECC71' },
  { id: 'published', name: 'Published', color: '#27AE60' },
]
export const DOC_WORKFLOW: WfAction[] = [
  { id: 'sendReview', name: 'Send to Review', from: ['draft'], to: 'inReview' },
  { id: 'approve', name: 'Approve', from: ['inReview'], to: 'approved', signature: true },
  { id: 'publish', name: 'Publish', from: ['approved'], to: 'published' },
  { id: 'rework', name: 'Back to Draft', from: ['inReview', 'approved', 'published'], to: 'draft' },
]

// ------------------------------------------------------------------ entities
export interface User { id: string; name: string; role: string; email: string; color: string; license: 'ALM' | 'REQ' | 'QA' | 'PRO' | 'Reviewer'; admin?: boolean }
export interface Project { id: string; name: string; group: string[]; prefix: string; lead: string; description: string; color: string; template: string }
export interface Comment { id: string; author: string; date: string; text: string; replies: Comment[]; resolved?: boolean }
export interface Attachment { id: string; name: string; size: number; author: string; date: string }
export interface Approval { user: string; status: 'waiting' | 'approved' | 'disapproved'; date?: string }
export interface Step { step: string; expected: string }
export interface WorkItem {
  id: string; project: string; type: TypeId; title: string; description: string; status: string; severity: string; priority: string
  assignee: string[]; author: string; created: string; updated: string; due?: string; plannedIn: string[]; resolution?: string
  estimate?: number; spent?: number; remaining?: number
  custom: Record<string, string | number | boolean>
  comments: Comment[]; attachments: Attachment[]; hyperlinks: { role: string; url: string }[]; approvals: Approval[]
  watchers: string[]; steps?: Step[]; signatures?: { user: string; meaning: string; date: string }[]
  tcLinks?: { id: string; name: string; type: string; rev: string }[]; categories?: string[]
}
export interface Link { from: string; role: string; to: string; suspect?: boolean }

export type Block =
  | { id: string; kind: 'h'; level: number; text: string }
  | { id: string; kind: 'p'; html: string }
  | { id: string; kind: 'wi'; wi: string }
  | { id: string; kind: 'table'; rows: string[][]; caption?: string }
  | { id: string; kind: 'diagram'; title: string; nodes: DNode[]; edges: [string, string][] }
  | { id: string; kind: 'formula'; tex: string; caption?: string }
  | { id: string; kind: 'toc' }
export interface DNode { id: string; label: string; x: number; y: number; w?: number; tone?: 'sensor' | 'ecu' | 'fn' | 'act' }
export interface DocComment { id: string; block: string; author: string; date: string; text: string; replies: Comment[]; resolved?: boolean }
export interface Signature { user: string; status: 'waiting' | 'signed' | 'declined'; date?: string; meaning?: string }
export interface Doc {
  id: string; project: string; space: string; title: string; docType: 'requirements' | 'testspec' | 'risk' | 'generic'; status: string
  author: string; created: string; updated: string; blocks: Block[]; comments: DocComment[]; signatures: Signature[]
  branchOf?: { doc: string; rev: number; frozen: Record<string, Pick<WorkItem, 'title' | 'description' | 'status'>> }
  derived?: string; mode?: 'sheet'
}
export interface Widget { id: string; kind: 'counts' | 'pie' | 'bar' | 'table' | 'trace' | 'testruns' | 'plan' | 'activity' | 'text' | 'riskmatrix' | 'kanban' | 'coverage' | 'docs'; title: string; query?: string; field?: string; text?: string; plan?: string; span?: 1 | 2 | 3 }
export interface ReportTmpl { kind: 'coverage' | 'approval' | 'stats'; src?: string; tgt?: string; via?: string; spec?: string; type?: string }
export interface Page { id: string; project: string; space: string; title: string; widgets: Widget[]; author: string; updated: string; kind?: 'report' | 'info'; tmpl?: ReportTmpl }
export interface Plan { id: string; project: string; name: string; parent?: string; template: 'release' | 'iteration'; start: string; due: string; status: 'notstarted' | 'inprogress' | 'done'; items: string[]; color: string; description: string; capacity?: number }
export interface StepResult { verdict: 'passed' | 'failed' | 'blocked' | ''; actual: string }
export interface TestRecord { tc: string; result: 'passed' | 'failed' | 'blocked' | 'notrun'; by?: string; date?: string; comment?: string; steps?: StepResult[]; defect?: string; signed?: boolean; duration?: number }
export interface TestRun { id: string; project: string; title: string; type: 'manual' | 'automated'; status: string; template: string; created: string; author: string; plan?: string; build?: string; params: Record<string, string>; records: TestRecord[]; comments: Comment[]; query?: string; doc?: string }
export interface Baseline { id: string; project: string; name: string; rev: number; date: string; author: string; description: string; snapshot: { items: Record<string, WorkItem>; links: Link[]; docs: Record<string, Block[]> } }
export interface Collection { id: string; project: string; name: string; status: 'open' | 'closed'; description: string; docs: { doc: string; rev: number }[]; upstream: string[]; created: string; author: string; updated?: string; closed?: string; pages?: string[]; runs?: string[] }
export interface Build { id: string; job: string; number: number; status: 'success' | 'unstable' | 'failed' | 'running'; date: string; duration: string; commit: string; tests: { passed: number; failed: number; skipped: number }; run?: string; trigger: string }
export interface Commit { hash: string; repo: string; author: string; date: string; message: string; items: string[]; files: { path: string; add: number; del: number }[] }
export interface MergeRequest { id: number; title: string; status: 'open' | 'merged' | 'closed'; author: string; source: string; target: string; items: string[]; updated: string }
export interface HistEntry { rev: number; date: string; user: string; target: string; kind: 'create' | 'change' | 'link' | 'unlink' | 'comment' | 'workflow' | 'approval' | 'doc' | 'run' | 'plan' | 'baseline' | 'attach' | 'sign'; field?: string; from?: string; to?: string; text: string; project: string }
export interface WorkRecord { id: string; user: string; item: string; date: string; hours: number; comment: string }
export interface SavedQuery { id: string; name: string; query: string; shared: boolean }
export interface Feature { id: string; name: string; kind: 'mandatory' | 'optional' | 'alternative'; parent?: string; requires?: string[] }
export interface Variant { id: string; name: string; features: string[]; market: string }

export interface DB {
  version: number; rev: number; me: string
  users: User[]; projects: Project[]
  items: Record<string, WorkItem>; links: Link[]; docs: Record<string, Doc>; pages: Record<string, Page>
  plans: Record<string, Plan>; runs: Record<string, TestRun>; baselines: Baseline[]; collections: Record<string, Collection>
  builds: Build[]; commits: Commit[]; mrs: MergeRequest[]; history: HistEntry[]; work: WorkRecord[]
  queries: SavedQuery[]; features: Feature[]; variants: Variant[]; variantRules: Record<string, string>
  counters: Record<string, number>; recent: { kind: string; id: string; title: string }[]
  settings: { copilot: boolean; mcp: boolean; rest: boolean; esign: boolean; view: string; similarity: boolean; validation: string }
  integrations: Record<string, boolean>
}

// ------------------------------------------------------------------ helpers
export const rpn = (w: WorkItem, suffix = '') => {
  const s = Number(w.custom['severityRating' + suffix] || 0), o = Number(w.custom['occurrenceRating' + suffix] || 0), d = Number(w.custom['detectionRating' + suffix] || 0)
  return s * o * d
}
export const rpnTone = (v: number) => (v >= 200 ? 'high' : v >= 100 ? 'mid' : v > 0 ? 'low' : 'none')
export const stripHtml = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const fmtDate = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
export const fmtDateTime = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}
export const uid = (p = 'x') => p + Math.random().toString(36).slice(2, 9)
export const fileSize = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B')

/** Outline numbers for headings and work items of a document ("1", "1.2", "2.1-3"). */
export function outline(blocks: Block[]) {
  const nums: Record<string, string> = {}
  const c = [0, 0, 0, 0, 0]
  let inSection = 0, cur = '0'
  for (const b of blocks) {
    if (b.kind === 'h') {
      c[b.level - 1]++
      for (let i = b.level; i < c.length; i++) c[i] = 0
      cur = nums[b.id] = c.slice(0, b.level).join('.')
      inSection = 0
    } else if (b.kind === 'wi') {
      inSection++
      nums[b.id] = cur + '-' + inSection
    }
  }
  return nums
}

// ------------------------------------------------------------------ word diff for compare views
export function wordDiff(a: string, b: string): { t: string; k: 'same' | 'add' | 'del' }[] {
  const A = a.split(/(\s+)/), B = b.split(/(\s+)/)
  const n = A.length, m = B.length
  if (n * m > 250000) return [{ t: a, k: 'del' }, { t: b, k: 'add' }]
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: { t: string; k: 'same' | 'add' | 'del' }[] = []
  let i = 0, j = 0
  const push = (t: string, k: 'same' | 'add' | 'del') => { const l = out[out.length - 1]; if (l && l.k === k) l.t += t; else out.push({ t, k }) }
  while (i < n && j < m) {
    if (A[i] === B[j]) { push(A[i], 'same'); i++; j++ }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { push(A[i], 'del'); i++ }
    else { push(B[j], 'add'); j++ }
  }
  while (i < n) push(A[i++], 'del')
  while (j < m) push(B[j++], 'add')
  return out
}

// ------------------------------------------------------------------ query engine (Lucene subset)
type QNode = { op: 'and' | 'or'; a: QNode; b: QNode } | { op: 'not'; a: QNode } | { op: 'term'; field?: string; value: string }

function tokenize(q: string) {
  const out: string[] = []
  let i = 0
  while (i < q.length) {
    const ch = q[i]
    if (/\s/.test(ch)) { i++; continue }
    if (ch === '(' || ch === ')') { out.push(ch); i++; continue }
    let j = i, s = ''
    while (j < q.length && !/\s/.test(q[j]) && q[j] !== ')' && !(q[j] === '(' && !s.endsWith(':'))) {
      if (q[j] === '"') { const k = q.indexOf('"', j + 1); const end = k < 0 ? q.length : k; s += q.slice(j, end + 1); j = end + 1; continue }
      if (q[j] === '(' && s.endsWith(':')) { const k = q.indexOf(')', j); const end = k < 0 ? q.length - 1 : k; s += q.slice(j, end + 1); j = end + 1; continue }
      s += q[j]; j++
    }
    out.push(s); i = j
  }
  return out
}
function parse(tokens: string[]): QNode | null {
  let p = 0
  const peek = () => tokens[p]
  const primary = (): QNode | null => {
    const t = peek()
    if (t === undefined) return null
    if (t === '(') { p++; const e = orExpr(); if (peek() === ')') p++; return e }
    if (t.toUpperCase() === 'NOT' || t === '-') { p++; const a = primary(); return a ? { op: 'not', a } : null }
    p++
    const k = t.indexOf(':')
    if (k > 0 && !t.startsWith('"')) return { op: 'term', field: t.slice(0, k), value: t.slice(k + 1) }
    return { op: 'term', value: t }
  }
  const andExpr = (): QNode | null => {
    let a = primary()
    while (a && peek() !== undefined && peek() !== ')' && peek()!.toUpperCase() !== 'OR') {
      if (peek()!.toUpperCase() === 'AND') p++
      const b = primary(); if (!b) break
      a = { op: 'and', a, b }
    }
    return a
  }
  const orExpr = (): QNode | null => {
    let a = andExpr()
    while (a && peek() !== undefined && peek()!.toUpperCase() === 'OR') { p++; const b = andExpr(); if (!b) break; a = { op: 'or', a, b } }
    return a
  }
  return orExpr()
}
const unq = (s: string) => s.replace(/^"|"$/g, '')
function matchValue(actual: string | string[] | undefined, pattern: string) {
  const vals = Array.isArray(actual) ? actual : [actual ?? '']
  const pats = pattern.startsWith('(') ? pattern.slice(1, -1).split(/\s+OR\s+|\s+/i).filter(Boolean).map(unq) : [unq(pattern)]
  return pats.some(pt => {
    const re = new RegExp('^' + pt.toLowerCase().replace(/[.+^${}|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$')
    return vals.some(v => re.test(String(v).toLowerCase()))
  })
}
export interface QueryCtx { links: Link[]; items: Record<string, WorkItem>; docOf: (id: string) => string | undefined }
function evalNode(n: QNode, w: WorkItem, ctx: QueryCtx): boolean {
  if (n.op === 'and') return evalNode(n.a, w, ctx) && evalNode(n.b, w, ctx)
  if (n.op === 'or') return evalNode(n.a, w, ctx) || evalNode(n.b, w, ctx)
  if (n.op === 'not') return !evalNode(n.a, w, ctx)
  if (n.op !== 'term') return false
  const v = n.value
  if (!n.field) {
    const t = unq(v).toLowerCase().replace(/\*/g, '')
    return (w.id + ' ' + w.title + ' ' + stripHtml(w.description)).toLowerCase().includes(t)
  }
  const f = n.field
  switch (f) {
    case 'id': return matchValue(w.id, v)
    case 'project': case 'project.id': return matchValue(w.project, v)
    case 'type': return matchValue(w.type, v)
    case 'status': return matchValue(w.status, v)
    case 'severity': return matchValue(w.severity, v)
    case 'priority': return matchValue(w.priority, v)
    case 'title': return matchValue(w.title.toLowerCase().split(/\W+/), v) || w.title.toLowerCase().includes(unq(v).toLowerCase().replace(/\*/g, ''))
    case 'description': return stripHtml(w.description).toLowerCase().includes(unq(v).toLowerCase().replace(/\*/g, ''))
    case 'assignee': case 'assignee.id': return matchValue(w.assignee.length ? w.assignee : ['__none'], v)
    case 'author': case 'author.id': return matchValue(w.author, v)
    case 'resolution': return matchValue(w.resolution || '', v)
    case 'plannedIn': case 'plannedIn.id': return matchValue(w.plannedIn, v)
    case 'document': return matchValue(ctx.docOf(w.id) || '', v)
    case 'HAS_VALUE': return !!(w as unknown as Record<string, unknown>)[v] || !!w.custom[v]
    case 'linkedWorkItems': case 'backlinkedWorkItems': {
      const [role, target = '*'] = v.split('=')
      const ls = f === 'linkedWorkItems' ? ctx.links.filter(l => l.from === w.id && (role === '*' || l.role === role)).map(l => l.to)
        : ctx.links.filter(l => l.to === w.id && (role === '*' || l.role === role)).map(l => l.from)
      return ls.length > 0 && matchValue(ls, target)
    }
    case 'suspect': return ctx.links.some(l => l.suspect && (l.from === w.id || l.to === w.id)) === (v === 'true')
    default: {
      const cv = w.custom[f]
      return matchValue(cv === undefined ? '' : String(cv).replace(/\s/g, '_'), v.replace(/\s/g, '_')) || matchValue(cv === undefined ? '' : String(cv), v)
    }
  }
}
export function runQuery(items: WorkItem[], q: string, ctx: QueryCtx): WorkItem[] {
  const trimmed = q.trim()
  if (!trimmed) return items
  let node: QNode | null = null
  try { node = parse(tokenize(trimmed)) } catch { node = null }
  if (!node) return items
  return items.filter(w => { try { return evalNode(node!, w, ctx) } catch { return false } })
}
export interface Bubble { field: string; values: string[] }
export const bubblesToQuery = (bs: Bubble[], text: string) => {
  const parts = bs.filter(b => b.values.length).map(b => b.values.length === 1 ? `${b.field}:${b.values[0]}` : `${b.field}:(${b.values.join(' OR ')})`)
  if (text.trim()) parts.push(text.trim())
  return parts.join(' AND ')
}
