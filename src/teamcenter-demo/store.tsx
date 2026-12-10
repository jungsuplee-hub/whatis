import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SERVER } from './aw/serverData'

// ---------------- object model (subset of the Teamcenter business objects shown in AW) ----------------
export type BomLine = { uid: string; qty: number; seq: number; refDes?: string; occName?: string }
export type Task = { uid: string; name: string; type: 'SelectSignoffTask' | 'PerformSignoffTask' | 'DoTask' | 'ReviewTask'; job: string; target: string; assignee: string; created: number; due?: number; state: 'Started' | 'Completed'; instructions?: string; decision?: string; comments?: string }
export type Job = { uid: string; name: string; template: string; targets: string[]; created: number; state: 'Started' | 'Completed'; tasks: string[]; history: { t: number; who: string; what: string }[] }
export type TcObj = {
  uid: string; type: string; cls: 'Item' | 'ItemRevision' | 'Dataset' | 'Folder' | 'Form' | 'Change' | 'ChangeRevision'
  name: string; desc?: string; id?: string; rev?: string; item?: string
  owner?: string; group?: string; created?: number; modified?: number; lastUser?: string
  status?: string; released?: number; checkedOut?: boolean
  contents?: string[]; revs?: string[]; bom?: BomLine[]; files?: string[]; refs?: string[]
  fileName?: string; fileSize?: string; text?: string; pages?: string[]
  impacted?: string[]; solutions?: string[]; problems?: string[]; implements?: string[]
  priority?: string; changeType?: string; uom?: string; folderKind?: 'home' | 'favorites' | 'newstuff' | 'mail' | 'active' | 'projects' | 'normal'
  classifiedIn?: string; job?: string
}
export type State = { objs: Record<string, TcObj>; recent: string[]; tasks: Record<string, Task>; jobs: Record<string, Job>; favorites: string[]; activeChange?: string; seq: number; loggedIn: boolean; alerts: { uid: string; t: number; text: string; read?: boolean }[] }

const D = (s: string) => { const m = s.match(/(\d{1,2})-(\w{3})-(\d{4})/); if (!m) { const t = Date.parse(s); return isNaN(t) ? Date.UTC(2026, 9, 27, 9) : t } return Date.UTC(+m[3], ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m[2]), +m[1], 9) }
export const ME = 'infodba (infodba)'
export const HOME = 'AwMAAAA45ndl8C'

const ICON_BY_TYPE: Record<string, string> = {
  Item: 'typeItem48.svg', ItemRevision: 'typeItemRevision48.svg', Document: 'typeDocument48.svg', DocumentRevision: 'typeDocumentRevision48.svg', PDF: 'typePdf48.svg', Text: 'typeDataset48.svg', MSPowerPointX: 'typeMsPowerpoint48.svg', MSWordX: 'typeMsWord48.svg', MSExcelX: 'typeMsExcel48.svg',
  Folder: 'typeFolder48.svg', Fnd0HomeFolder: 'typeHomeFolder48.svg', 'Newstuff Folder': 'typeFolder48.svg', 'Mail Folder': 'typeFolder48.svg', Awp0FavoritesFolder: 'typeFavoritesFolder48.svg', Awp0MySearchFolder: 'typeSearchFolderCollection48.svg', Awp0ProjectDataFolder: 'typeSecurityProjectCollection48.svg',
  ChangeRequestRevision: 'typeChangeRequestRevision48.svg', ProblemReportRevision: 'typeProblemReportRevision48.svg', ChangeNoticeRevision: 'typeChangeNoticeRevision48.svg', ChangeRequest: 'typeChangeRequestRevision48.svg', ProblemReport: 'typeProblemReportRevision48.svg', ChangeNotice: 'typeChangeNoticeRevision48.svg',
  'MENCMachining Revision': 'typeMEProcess48.svg', MENCMachining: 'typeMEProcess48.svg', Mfg0CMMInspMEOPRevision: 'typeMEProcess48.svg', Arm0HeaderFooterRevision: 'typeHtmlHeaderFooterTemplate48.svg', Arm1ReqQualityStandards: 'typeDataset48.svg',
}
export const typeIcon = (o?: TcObj) => !o ? 'typeDataset48.svg' : ICON_BY_TYPE[o.type] || (o.cls === 'ItemRevision' ? 'typeItemRevision48.svg' : o.cls === 'Item' ? 'typeItem48.svg' : o.cls === 'Folder' ? 'typeFolder48.svg' : 'typeDataset48.svg')
export const TYPE_LABEL: Record<string, string> = { ItemRevision: 'Item Revision', Item: 'Item', DocumentRevision: 'Document Revision', Document: 'Document', PDF: 'PDF', Text: 'Text', MSPowerPointX: 'MS PowerPointX', MSWordX: 'MS WordX', MSExcelX: 'MS ExcelX', Folder: 'Folder', Fnd0HomeFolder: 'Home Folder', ChangeRequestRevision: 'Change Request Revision', ProblemReportRevision: 'Problem Report Revision', ChangeNoticeRevision: 'Change Notice Revision', ChangeRequest: 'Change Request', ProblemReport: 'Problem Report', ChangeNotice: 'Change Notice', 'MENCMachining Revision': 'NC Machining Operation Revision', Mfg0CMMInspMEOPRevision: 'CMM Inspection Operation Revision', Arm0HeaderFooterRevision: 'HTML Header Footer Template Revision', Arm1ReqQualityStandards: 'Arm1ReqQualityStandards' }
export const typeLabel = (t: string) => TYPE_LABEL[t] || t
export const objStr = (o?: TcObj) => !o ? '' : o.cls === 'ItemRevision' || o.cls === 'ChangeRevision' ? `${o.id}/${o.rev};1-${o.name}` : o.cls === 'Item' || o.cls === 'Change' ? `${o.id}-${o.name}` : o.name
export const isRev = (o?: TcObj) => !!o && (o.cls === 'ItemRevision' || o.cls === 'ChangeRevision')

// ---------------- seed: server export + PoC sample data created on the real server ----------------
function seed(): State {
  const objs: Record<string, TcObj> = {}
  const put = (o: TcObj) => { objs[o.uid] = { owner: ME, group: 'dba', created: o.modified, lastUser: o.owner || ME, ...o }; return o }
  for (const s of SERVER.objects) {
    const cell = Object.fromEntries(s.cells.map(c => [c[0], c[1]])) as Record<string, string>
    const t = cell['Date Modified'] ? D(cell['Date Modified']) : Date.UTC(2026, 9, 23, 9)
    const isRevType = /Revision$/.test(s.cls)
    const isChange = /^(ChangeRequest|ProblemReport|ChangeNotice)Revision$/.test(s.type)
    const ds = ['PDF', 'Text', 'MSPowerPointX', 'Arm1ReqQualityStandards'].includes(s.type)
    put({ uid: s.uid, type: s.type, cls: isChange ? 'ChangeRevision' : isRevType ? 'ItemRevision' : ds ? 'Dataset' : 'Item', name: s.name, desc: s.desc || undefined, id: s.id || undefined, rev: s.rev || undefined, item: s.item || undefined, owner: cell.Owner || ME, modified: t, created: t })
    if (isRevType && s.item && !objs[s.item]) put({ uid: s.item, type: isChange ? s.type.replace('Revision', '') : s.type.replace(/ ?Revision$/, ''), cls: isChange ? 'Change' : 'Item', name: s.name, id: s.id, revs: [s.uid], modified: t, created: t })
  }
  const T = (d: string) => D(d)
  // dataset details
  const ds = (uid: string, o: Partial<TcObj>) => { if (objs[uid]) Object.assign(objs[uid], o) }
  ds('wwMAAAkU5ndl8C', { fileName: 'config.json', fileSize: '6 KB', desc: 'Object created by Import File', text: '{\n  "qbuddi_prompts": {\n    "audit_finding": {\n      "target": "C2IssueRevision",\n      "prompt": {\n        "task": "You are an expert audit assistant Generate a list of possible audit findings based on the guideline categories from qa0FindingGuideline. If historical data is available, analyze it to uncover patterns and issues. If no historical data is available, create realistic findings for each guideline category.",\n        "instructions": "If historical data is provided, analyze it to extract patterns, trends, anomalies, or insights relevant to the current task."\n      }\n    }\n  }\n}' })
  // folders
  const folder = (uid: string, name: string, contents: string[], t: string, type = 'Folder', kind: TcObj['folderKind'] = 'normal', desc?: string) => put({ uid, type, cls: 'Folder', name, contents, modified: T(t), created: T(t), folderKind: kind, desc })
  const fol = ['CAM Express Tutorials|23-Oct-2026', 'CAM Machining Knowledge|23-Oct-2026', 'CAM Setup Templates|23-Oct-2026', 'ClientCache|22-Oct-2026', 'CMM Setup Templates|23-Oct-2026', 'MetaDataStamp Templates|22-Oct-2026', 'RequirementsManagement Templates|22-Oct-2026', 'Unigraphics seed parts|23-Oct-2026', 'Unigraphics UDF parts|23-Oct-2026']
  const fuids = fol.map((f, i) => { const [n, d] = f.split('|'); return folder('FOLDER' + i, n, [], d).uid })
  folder('MAILBOX', 'Mailbox', [], '21-Oct-2026', 'Mail Folder', 'mail')
  folder('NEWSTUFF', 'Newstuff', [], '27-Oct-2026', 'Newstuff Folder', 'newstuff')
  // PoC sample data (created on the real server 10-Dec-2026)
  const now = Date.UTC(2026, 11, 10, 7, 42)
  const part = (id: string, name: string, desc: string, rev: string, item: string, m = now) => { put({ uid: item, type: 'Item', cls: 'Item', id, name, revs: [rev], modified: m, created: m, uom: 'each' }); put({ uid: rev, type: 'ItemRevision', cls: 'ItemRevision', id, rev: 'A', name, desc, item, modified: m, created: m, uom: 'each' }); return rev }
  const P: Record<string, string> = {
    edu: part('000050', 'Electric Drive Unit', 'EDU-1000 integrated e-axle drive unit (PoC sample)', 'QYJAAAl95ndl8C', 'QYFAAAl95ndl8C'),
    housing: part('EDU-1100', 'Motor Housing', 'Die-cast aluminium housing, A356-T6', 'Q0IAAAl95ndl8C', 'Q0EAAAl95ndl8C'),
    stator: part('EDU-1200', 'Stator Assembly', 'Hairpin winding stator, 48 slots', 'Q4NAAAl95ndl8C', 'Q4JAAAl95ndl8C'),
    rotor: part('EDU-1300', 'Rotor Assembly', 'IPM rotor with NdFeB magnets', 'gACAAAl95ndl8C', 'Q8OAAAl95ndl8C'),
    shaft: part('EDU-1310', 'Rotor Shaft', '42CrMo4 hollow shaft', 'gEHAAAl95ndl8C', 'gEDAAAl95ndl8C'),
    magnet: part('EDU-1320', 'Permanent Magnet Set', 'N42SH segmented magnets', 'gIMAAAl95ndl8C', 'gIIAAAl95ndl8C'),
    inverter: part('EDU-1400', 'Inverter Module', 'SiC 800 V traction inverter', 'gQBAAAl95ndl8C', 'gMNAAAl95ndl8C'),
    gearbox: part('EDU-1500', 'Reduction Gearbox', 'Two-stage helical, ratio 9.7:1', 'gUGAAAl95ndl8C', 'gUCAAAl95ndl8C'),
    jacket: part('EDU-1600', 'Cooling Jacket', 'Water-glycol spiral jacket', 'gYLAAAl95ndl8C', 'gYHAAAl95ndl8C'),
    bearing: part('STD-6206', 'Bearing 6206-2RS', 'Deep groove ball bearing', 'ggAAAAl95ndl8C', 'gcMAAAl95ndl8C'),
    bolt: part('STD-M825', 'Hex Bolt M8x25', 'ISO 4017, class 10.9', 'gkFAAAl95ndl8C', 'gkBAAAl95ndl8C'),
  }
  objs[P.edu].bom = [{ uid: P.housing, qty: 1, seq: 10 }, { uid: P.stator, qty: 1, seq: 20 }, { uid: P.rotor, qty: 1, seq: 30 }, { uid: P.inverter, qty: 1, seq: 40 }, { uid: P.gearbox, qty: 1, seq: 50 }, { uid: P.jacket, qty: 1, seq: 60 }, { uid: P.bolt, qty: 12, seq: 70 }]
  objs[P.rotor].bom = [{ uid: P.shaft, qty: 1, seq: 10 }, { uid: P.magnet, qty: 1, seq: 20 }, { uid: P.bearing, qty: 2, seq: 30 }]
  // specification document attached to the top assembly (demo dataset)
  put({ uid: 'DS_EDU_SPEC', type: 'PDF', cls: 'Dataset', name: 'EDU-1000 Product Specification', fileName: 'EDU-1000_Product_Specification.pdf', fileSize: '412 KB', modified: now, created: now, pages: ['EDU-1000 Electric Drive Unit', 'Product Specification · Rev A', 'Peak power 180 kW · Continuous 120 kW', 'Peak torque 4 200 N·m at wheel', 'SiC inverter 800 V · Efficiency 96.5 %', 'Mass 78 kg · Coolant WEG 50/50 · 10 L/min'] })
  objs[P.edu].files = ['DS_EDU_SPEC']
  const chg = (uid: string, item: string, type: string, id: string, name: string, desc: string, extra: Partial<TcObj>) => { put({ uid: item, type, cls: 'Change', id, name, revs: [uid], modified: now, created: now }); put({ uid, type: type + 'Revision', cls: 'ChangeRevision', id, rev: 'A', name, desc, item, modified: now, created: now, ...extra }) }
  chg('AONAAAl95ndl8C', 'AOJAAAl95ndl8C', 'ProblemReport', 'PR-000001', 'Inverter overheating at sustained 150 kW', 'Thermal derating observed after 12 min at 150 kW on dyno test DT-114.', { problems: [P.inverter], priority: 'High', changeType: 'Problem Report' })
  chg('AWMAAAl95ndl8C', 'AWIAAAl95ndl8C', 'ChangeRequest', 'ECR-000001', 'Improve inverter cooling path', 'Increase coolant channel cross-section and add thermal interface pad between SiC module and cold plate.', { impacted: [P.inverter, P.jacket], problems: ['AONAAAl95ndl8C'], priority: 'High', changeType: 'Change Request' })
  chg('AeHAAAl95ndl8C', 'AeDAAAl95ndl8C', 'ChangeNotice', 'ECN-000001', 'Cooling jacket redesign for EDU-1000', 'Release EDU-1600 Rev B cooling jacket and EDU-1400 Rev B inverter module.', { impacted: [P.inverter, P.jacket], implements: ['AWMAAAl95ndl8C'], changeType: 'Change Notice' })
  // other documents on the server
  ds('QwBAAAzZ5ndl8C', { fileName: 'AWS_Infrastructure_Setup_2606.pdf', fileSize: '1.2 MB', pages: ['AWS Infrastructure Setup', 'Active Workspace 2606', 'EC2 · RDS · S3 · FMS cache', 'Network: ap-northeast-2', 'Ports 3000 (AW gateway) · 8080 (Tc web tier)'] })
  ds('AoDAAAjm5ndl8C', { fileName: 'ORION-27_Fictional_Retrieval_Sample.pdf', fileSize: '284 KB', pages: ['ORION-27', 'Fictional Retrieval Sample', 'Document for retrieval / search testing', 'Contents: overview, specifications, appendix'] })
  ds('QBKAAAjm5ndl8C', { fileName: 'MICE_제안서_초안_f7a02028.pptx', fileSize: '2.4 MB' })
  if (objs['A9JAAAjm5ndl8C']) objs['A9JAAAjm5ndl8C'].files = ['QBKAAAjm5ndl8C']
  if (objs['AcKAAAjm5ndl8C']) objs['AcKAAAjm5ndl8C'].files = ['AoDAAAjm5ndl8C']
  if (objs['QkAAAAzZ5ndl8C']) objs['QkAAAAzZ5ndl8C'].files = ['QwBAAAzZ5ndl8C']
  // Home folder and Explorer roots
  const docSample = objs['AcKAAAjm5ndl8C']?.item || 'AcKAAAjm5ndl8C'
  folder(HOME, 'Home', [...fuids.slice(0, 5), 'MAILBOX', fuids[5], 'NEWSTUFF', fuids[6], docSample, fuids[7], fuids[8], 'QYFAAAl95ndl8C'], '27-Oct-2026', 'Fnd0HomeFolder', 'home', 'Your personal space to create, collect, and organize data.')
  folder('FAVORITES', 'Favorites', [], '21-Oct-2026', 'Awp0FavoritesFolder', 'favorites')
  folder('ACTIVE', 'Active Folders', [], '21-Oct-2026', 'Awp0MySearchFolder', 'active', 'All Active Folders owned or shared with me')
  folder('PROJECTS', 'Projects', [], '21-Oct-2026', 'Awp0ProjectDataFolder', 'projects')
  // workflow started on the server for the PoC sample
  const jobs: Record<string, Job> = {}, tasks: Record<string, Task> = {}
  const wf = (target: string, n: number) => {
    const o = objs[target]; const ju = 'JOB' + n, tu = 'TASK' + n
    jobs[ju] = { uid: ju, name: 'TCM Release Process: ' + objStr(o), template: 'TCM Release Process', targets: [target], created: now + n * 60000, state: 'Started', tasks: [tu], history: [{ t: now + n * 60000, who: ME, what: 'Started' }] }
    tasks[tu] = { uid: tu, name: 'select-signoff-team', type: 'SelectSignoffTask', job: ju, target, assignee: ME, created: now + n * 60000, state: 'Started', instructions: 'Select the reviewers who will approve the release of the targets.' }
    o.job = ju
  }
  wf(P.edu, 1); wf(P.inverter, 2)
  const recent = [P.edu, 'wwMAAAkU5ndl8C', 'AoDAAAjm5ndl8C', 'QwBAAAzZ5ndl8C', 'A9JAAAjm5ndl8C', 'QBKAAAjm5ndl8C', 'FOLDER0', 'FOLDER1', 'FOLDER6', 'AcKAAAjm5ndl8C'].filter(u => objs[u])
  return { objs, recent, tasks, jobs, favorites: [], seq: 51, loggedIn: false, alerts: [] }
}

// ---------------- store ----------------
const KEY = 'tc-aw2606-demo-v1'
type Ctx = { s: State; set: (f: (s: State) => State | void) => void; reset: () => void; get: (uid?: string) => TcObj | undefined; nextId: () => string; uidSeq: () => string; toast: (m: string) => void; msg: string | null; touch: (uid: string) => void }
const C = createContext<Ctx>(null as unknown as Ctx)
export const useStore = () => useContext(C)
export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(() => { try { const t = localStorage.getItem(KEY); if (t) return JSON.parse(t) } catch { /* ignore */ } return seed() })
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<number>(0)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const set = useCallback((f: (s: State) => State | void) => setS(prev => { const c = structuredClone(prev); const r = f(c); return r || c }), [])
  const ctx = useMemo<Ctx>(() => ({
    s, set, msg,
    reset: () => { const n = seed(); n.loggedIn = true; setS(n) },
    get: (uid?: string) => uid ? s.objs[uid] : undefined,
    nextId: () => String(s.seq).padStart(6, '0'),
    uidSeq: () => 'N' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    toast: (m: string) => { setMsg(m); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(null), 4000) },
    touch: (uid: string) => set(st => { st.recent = [uid, ...st.recent.filter(u => u !== uid)].slice(0, 20) }),
  }), [s, set, msg])
  return <C.Provider value={ctx}>{children}</C.Provider>
}
