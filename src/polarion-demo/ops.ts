// Mutations applied to a draft copy of the demo database. Every change is
// recorded as a revision in the project history (like Polarion's SVN-backed store).
import {
  actionsFor, type Block, type DB, type Doc, type HistEntry, type Link, type Plan, type TestRun, type TypeId,
  type WorkItem, uid, roleDef, statusOpt, DOC_WORKFLOW,
} from './model'

export const nowIso = () => new Date().toISOString()

export function hist(d: DB, e: Omit<HistEntry, 'rev' | 'date'>) {
  d.rev += 1
  d.history.push({ ...e, rev: d.rev, date: nowIso() })
  return d.rev
}

const SIMPLE_FIELDS: (keyof WorkItem)[] = ['title', 'description', 'status', 'severity', 'priority', 'resolution', 'due', 'estimate', 'remaining', 'spent']

export function updateItem(d: DB, me: string, id: string, patch: Partial<WorkItem>, note?: string) {
  const w = d.items[id]
  if (!w) return
  const changed: string[] = []
  for (const k of SIMPLE_FIELDS) {
    if (k in patch && (patch as Record<string, unknown>)[k] !== (w as unknown as Record<string, unknown>)[k]) {
      const from = String((w as unknown as Record<string, unknown>)[k] ?? '')
      const to = String((patch as Record<string, unknown>)[k] ?? '')
      ;(w as unknown as Record<string, unknown>)[k] = (patch as Record<string, unknown>)[k]
      changed.push(k)
      hist(d, { user: me, target: id, kind: k === 'status' ? 'workflow' : 'change', field: k, from, to, text: k === 'status' ? `changed status of ${id} to ${statusOpt(w.type, to).name}` : `changed ${k} of ${id}`, project: w.project })
    }
  }
  if (patch.assignee && patch.assignee.join(',') !== w.assignee.join(',')) {
    hist(d, { user: me, target: id, kind: 'change', field: 'assignee', from: w.assignee.join(', '), to: patch.assignee.join(', '), text: `changed assignee of ${id}`, project: w.project })
    w.assignee = [...patch.assignee]; changed.push('assignee')
  }
  if (patch.plannedIn && patch.plannedIn.join(',') !== w.plannedIn.join(',')) {
    hist(d, { user: me, target: id, kind: 'change', field: 'plannedIn', from: w.plannedIn.join(', '), to: patch.plannedIn.join(', '), text: `changed planned in of ${id}`, project: w.project })
    Object.values(d.plans).forEach(p => {
      const has = p.items.includes(id), should = patch.plannedIn!.includes(p.id)
      if (has && !should) p.items = p.items.filter(x => x !== id)
      if (!has && should) p.items.push(id)
    })
    w.plannedIn = [...patch.plannedIn]; changed.push('plannedIn')
  }
  if (patch.custom) {
    for (const [k, v] of Object.entries(patch.custom)) {
      if (w.custom[k] !== v) {
        hist(d, { user: me, target: id, kind: 'change', field: k, from: String(w.custom[k] ?? ''), to: String(v ?? ''), text: `changed ${k} of ${id}`, project: w.project })
        w.custom[k] = v; changed.push(k)
      }
    }
  }
  if (patch.steps) { w.steps = patch.steps.map(s => ({ ...s })); changed.push('steps'); hist(d, { user: me, target: id, kind: 'change', field: 'testSteps', text: `changed test steps of ${id}`, project: w.project }) }
  if (changed.length) {
    w.updated = nowIso()
    // Polarion marks links "suspect" when the linked (upstream) item changes its content.
    if (changed.includes('title') || changed.includes('description')) d.links.forEach(l => { if (l.to === id && ['verifies', 'refines', 'implements', 'assesses'].includes(l.role)) l.suspect = true })
  }
  if (note) hist(d, { user: me, target: id, kind: 'change', text: note, project: w.project })
  return changed
}

export function createItem(d: DB, me: string, project: string, data: Partial<WorkItem> & { type: TypeId; title: string }) {
  const p = d.projects.find(x => x.id === project)!
  d.counters[p.prefix] = (d.counters[p.prefix] || 900) + 1
  const id = p.prefix + '-' + d.counters[p.prefix]
  const req = data.type === 'systemrequirement' || data.type === 'softwarerequirement'
  const w: WorkItem = {
    id, project, type: data.type, title: data.title, description: data.description || '', status: data.status || (req ? 'draft' : 'open'),
    severity: data.severity || (req ? 'should_have' : 'normal'), priority: data.priority || 'medium', assignee: data.assignee || [me], author: me,
    created: nowIso(), updated: nowIso(), plannedIn: data.plannedIn || [], custom: data.custom || {}, comments: [], attachments: [], hyperlinks: [],
    approvals: [], watchers: [me], steps: data.steps, due: data.due,
  }
  if (!w.steps && (w.type === 'systemtestcase' || w.type === 'softwaretestcase' || w.type === 'testcase')) w.steps = [{ step: '', expected: '' }]
  d.items[id] = w
  w.plannedIn.forEach(pid => { if (d.plans[pid] && !d.plans[pid].items.includes(id)) d.plans[pid].items.push(id) })
  hist(d, { user: me, target: id, kind: 'create', text: `created ${id} – ${w.title}`, project })
  return id
}

export function deleteItem(d: DB, me: string, id: string) {
  const w = d.items[id]
  if (!w) return
  delete d.items[id]
  d.links = d.links.filter(l => l.from !== id && l.to !== id)
  Object.values(d.docs).forEach(doc => { doc.blocks = doc.blocks.filter(b => !(b.kind === 'wi' && b.wi === id)) })
  Object.values(d.plans).forEach(p => { p.items = p.items.filter(x => x !== id) })
  hist(d, { user: me, target: id, kind: 'change', text: `deleted ${id} – ${w.title}`, project: w.project })
}

export function addLink(d: DB, me: string, from: string, role: string, to: string) {
  if (d.links.some(l => l.from === from && l.to === to && l.role === role) || from === to) return false
  d.links.push({ from, role, to })
  hist(d, { user: me, target: from, kind: 'link', field: 'linkedWorkItems', to: `${roleDef(role).name} ${to}`, text: `linked ${from} ${roleDef(role).name} ${to}`, project: d.items[from]?.project || 'drivepilot' })
  if (d.items[from]) d.items[from].updated = nowIso()
  return true
}
export function removeLink(d: DB, me: string, l: Link) {
  d.links = d.links.filter(x => !(x.from === l.from && x.to === l.to && x.role === l.role))
  hist(d, { user: me, target: l.from, kind: 'unlink', field: 'linkedWorkItems', from: `${roleDef(l.role).name} ${l.to}`, text: `removed link ${l.from} ${roleDef(l.role).name} ${l.to}`, project: d.items[l.from]?.project || 'drivepilot' })
}
export function clearSuspect(d: DB, me: string, l: Link) {
  const x = d.links.find(y => y.from === l.from && y.to === l.to && y.role === l.role)
  if (x) { x.suspect = false; hist(d, { user: me, target: l.from, kind: 'link', text: `cleared suspect flag ${l.from} → ${l.to}`, project: d.items[l.from]?.project || 'drivepilot' }) }
}

export function addComment(d: DB, me: string, id: string, text: string, parent?: string) {
  const w = d.items[id]
  if (!w) return
  const c = { id: uid('c'), author: me, date: nowIso(), text, replies: [] }
  if (parent) { const p = w.comments.find(x => x.id === parent); if (p) p.replies.push(c) } else w.comments.push(c)
  hist(d, { user: me, target: id, kind: 'comment', text: `commented on ${id}`, project: w.project })
}

export function runAction(d: DB, me: string, id: string, action: string, extra: Partial<WorkItem> = {}) {
  const w = d.items[id]
  if (!w) return
  const a = actionsFor(w.type, w.status).find(x => x.id === action)
  if (!a) return
  const patch: Partial<WorkItem> = { ...extra, status: a.to }
  if (a.clears?.includes('resolution')) patch.resolution = ''
  updateItem(d, me, id, patch)
}

export function setApproval(d: DB, me: string, id: string, status: 'approved' | 'disapproved' | 'waiting', user = me) {
  const w = d.items[id]
  if (!w) return
  const a = w.approvals.find(x => x.user === user)
  if (a) { a.status = status; a.date = nowIso() } else w.approvals.push({ user, status, date: status === 'waiting' ? undefined : nowIso() })
  hist(d, { user: me, target: id, kind: 'approval', text: status === 'waiting' ? `requested approval of ${id} from ${user}` : `${status} ${id}`, project: w.project })
}

export function signItem(d: DB, me: string, id: string, meaning: string) {
  const w = d.items[id]
  if (!w) return
  w.signatures = [...(w.signatures || []), { user: me, meaning, date: nowIso() }]
  hist(d, { user: me, target: id, kind: 'sign', text: `signed ${id} (${meaning})`, project: w.project })
}

// ------------------------------------------------------------------ documents
export function setBlocks(d: DB, me: string, docId: string, blocks: Block[], text = 'edited document') {
  const doc = d.docs[docId]
  if (!doc) return
  doc.blocks = blocks
  doc.updated = nowIso()
  hist(d, { user: me, target: docId, kind: 'doc', text: `${text} "${doc.title}"`, project: doc.project })
}
export function docAction(d: DB, me: string, docId: string, action: string) {
  const doc = d.docs[docId]
  const a = DOC_WORKFLOW.find(x => x.id === action && x.from.includes(doc.status))
  if (!a) return
  const from = doc.status
  doc.status = a.to
  doc.updated = nowIso()
  if (a.to === 'inReview') doc.signatures = doc.signatures.map(s => s.status === 'declined' ? { ...s, status: 'waiting' } : s)
  hist(d, { user: me, target: docId, kind: 'workflow', field: 'status', from, to: a.to, text: `changed status of document "${doc.title}" to ${a.name === 'Send to Review' ? 'In Review' : a.to}`, project: doc.project })
}
export function createDoc(d: DB, me: string, project: string, space: string, title: string, docType: Doc['docType'], blocks?: Block[]) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + Math.random().toString(36).slice(2, 5)
  d.docs[id] = { id, project, space, title, docType, status: 'draft', author: me, created: nowIso(), updated: nowIso(), blocks: blocks || [{ id: uid('b'), kind: 'h', level: 1, text: 'Introduction' }, { id: uid('b'), kind: 'p', html: '' }], comments: [], signatures: [] }
  hist(d, { user: me, target: id, kind: 'doc', text: `created document "${title}"`, project })
  return id
}

// ------------------------------------------------------------------ testing
export function createRun(d: DB, me: string, project: string, data: Partial<TestRun> & { title: string; records: TestRun['records'] }) {
  const n = Object.keys(d.runs).length + 1
  const stamp = new Date()
  const id = (data.type === 'automated' ? 'DP-AUTO-' : 'DP-RUN-') + String(stamp.getMonth() + 1).padStart(2, '0') + String(stamp.getDate()).padStart(2, '0') + '-' + n
  d.runs[id] = { id, project, title: data.title, type: data.type || 'manual', status: 'open', template: data.template || 'Manual System Test', created: nowIso(), author: me, plan: data.plan, build: data.build, params: data.params || {}, records: data.records, comments: [], query: data.query }
  hist(d, { user: me, target: id, kind: 'run', text: `created test run ${id} – ${data.title}`, project })
  return id
}
export function recordResult(d: DB, me: string, runId: string, rec: TestRun['records'][number]) {
  const r = d.runs[runId]
  const i = r.records.findIndex(x => x.tc === rec.tc)
  if (i >= 0) r.records[i] = rec; else r.records.push(rec)
  if (r.status === 'open') r.status = 'inProgress'
  if (r.records.every(x => x.result !== 'notrun')) r.status = r.records.some(x => x.result === 'failed') ? 'failed' : r.records.some(x => x.result === 'blocked') ? 'inProgress' : 'passed'
  hist(d, { user: me, target: runId, kind: 'run', text: `executed ${rec.tc} in ${runId}: ${rec.result === 'notrun' ? 'Not Tested' : rec.result[0].toUpperCase() + rec.result.slice(1)}`, project: r.project })
}

// ------------------------------------------------------------------ planning
export function createPlan(d: DB, me: string, plan: Omit<Plan, 'id'>) {
  const id = plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).slice(2, 5)
  d.plans[id] = { ...plan, id }
  plan.items.forEach(i => { if (d.items[i] && !d.items[i].plannedIn.includes(id)) d.items[i].plannedIn.push(id) })
  hist(d, { user: me, target: id, kind: 'plan', text: `created plan "${plan.name}"`, project: plan.project })
  return id
}

export function snapshotOf(d: DB) {
  return JSON.parse(JSON.stringify({ items: d.items, links: d.links, docs: Object.fromEntries(Object.entries(d.docs).map(([k, x]) => [k, x.blocks])) }))
}
