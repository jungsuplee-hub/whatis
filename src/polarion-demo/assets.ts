/// <reference types="vite/client" />
/**
 * Real Polarion 2612 UI images (captured from a Polarion 2612 server, paths kept as below /polarion/).
 * Emitted as separate files (no inlining) so only the icons actually shown are loaded.
 */
const FILES = import.meta.glob('./img/**/*.{png,gif,svg,jpg}', { eager: true, query: '?no-inline', import: 'default' }) as Record<string, string>

/** URL of a Polarion UI image by its path below /polarion/, e.g. 'ria/images/topicIcons/home.svg'. */
export function img(path: string): string {
  const p = path.replace(/^\/?polarion\//, '').replace(/^\//, '')
  return FILES['./img/' + p] || ''
}
const E = (f: string) => img('icons/default/enums/' + f)

/** Work item type icons of the V-Model template (workitem-type-enum.xml). */
const TYPE_ICON: Record<string, string> = {
  systemrequirement: 'type_purple_spec.png', systemtestcase: 'type_purple_testcase.png',
  softwarerequirement: 'type_blue_spec.png', softwaretestcase: 'type_blue_testcase.png',
  risk: 'type_risk.gif', release: 'type_work_package.png', workpackage: 'type_userstory.gif', task: 'type_task.gif',
  changerequest: 'type_changerequest.gif', issue: 'type_bug.gif', testcase: 'type_test.gif', unittestcase: 'type_unit_testcase.png',
}
export const typeIcon = (t: string) => E(TYPE_ICON[t] || 'type_task.gif')

const STATUS_ICON: Record<string, string> = {
  draft: 'req_status_draft.gif', reviewed: 'req_status_reviewed.gif', approved: 'req_status_approved.gif', rejected: 'req_status_rejected.gif',
  open: 'status_open.gif', inprogress: 'build_WAITING.png', inProgress: 'build_WAITING.png', reopened: 'req_status_changes_needed.gif',
  done: 'req_status_approved.gif', verified: 'req_status_verified.gif', active: 'req_status_reviewed.gif', inactive: 'testcase_failed.gif',
  accepted: 'req_status_accepted.gif', implemented: 'req_status_implemented.gif', changesneeded: 'req_status_changes_needed.gif',
  analyzed: 'req_status_reviewed.gif', actionspending: 'req_status_implemented.gif', actionstaken: 'req_status_approved.gif',
  closed: 'status_closed.gif', resolved: 'status_resolved.gif', complete: 'req_status_approved.gif', published: 'req_status_verified.gif',
  inReview: 'req_status_reviewed.gif', finished: 'req_status_approved.gif', notrun: 'status_open.gif',
}
const SEVERITY_ICON: Record<string, string> = {
  must_have: 'severity_blocker.gif', should_have: 'severity_major.gif', nice_to_have: 'severity_minor.gif', will_not_have: 'severity_trivial.gif',
  blocker: 'severity_blocker.gif', critical: 'severity_critical.gif', major: 'severity_major.gif', normal: 'severity_normal.gif', minor: 'severity_minor.gif', trivial: 'severity_trivial.gif',
}
const PRIORITY_ICON: Record<string, string> = { highest: 'priority_highest.gif', high: 'priority_high.gif', medium: 'priority_medium.gif', low: 'priority_low.gif', lowest: 'priority_lowest.gif' }
const RESULT_ICON: Record<string, string> = { passed: 'testcase_passed.gif', failed: 'testcase_failed.gif', blocked: 'testcase_blocked.gif' }
const RISK_ICON: Record<string, string> = { high: 'severity_critical.gif', moderate: 'severity_major.gif', low: 'severity_normal.gif' }

export type EnumKind = 'status' | 'severity' | 'priority' | 'result' | 'risk'
/** Icon of an enumeration option as configured in the V-Model template ('' if none). */
export function enumIcon(id: string, kind: EnumKind): string {
  const m = kind === 'status' ? STATUS_ICON : kind === 'severity' ? SEVERITY_ICON : kind === 'priority' ? PRIORITY_ICON : kind === 'result' ? RESULT_ICON : RISK_ICON
  return m[id] ? E(m[id]) : ''
}

/** Topic / navigation icons. */
export const NAV = {
  home: img('icons/default/topicIcons/home.svg'),
  dashboard: img('icons/default/topicIcons/quality.svg'),
  requirements: img('icons/default/topicIcons/Travel_103-map.svg'),
  design: img('icons/default/topicIcons/Fancy_240-sketchbook.svg'),
  risks: img('icons/default/topicIcons/Fancy_25-weather.svg'),
  planning: img('icons/default/topicIcons/Sport_129-golf.svg'),
  development: img('icons/default/topicIcons/App_20-gear-2.svg'),
  testing: img('icons/default/topicIcons/Tools_258-checkmark.svg'),
  maintenance: img('icons/default/topicIcons/Travel_247-dancesteps.svg'),
  workitems: img('ria/images/topicIcons/workItems.svg'),
  documents: img('ria/images/topicIcons/documentsAndWiki.svg'),
  plans: img('ria/images/topicIcons/plans.svg'),
  testruns: img('ria/images/topicIcons/testruns.svg'),
  baselines: img('ria/images/topicIcons/baselines.svg'),
  collections: img('ria/images/topicIcons/collectionsTopic.svg'),
  reports: img('ria/images/topicIcons/reports.svg'),
  builds: img('ria/images/topicIcons/builds.svg'),
  repository: img('ria/images/topicIcons/repository.svg'),
  variants: img('ria/images/topicIcons/variants.svg'),
  timesheet: img('ria/images/topicIcons/App_11-clock.svg'),
  wiki: img('ria/images/topicIcons/wiki1.svg'),
  traceability: img('ria/images/topicIcons/radar.svg'),
  search: img('ria/images/topicIcons/search.svg'),
  quality: img('ria/images/topicIcons/quality.svg'),
  project: img('ria/images/topicIcons/project.svg'),
  users: img('ria/images/topicIcons/users.svg'),
  index: img('ria/images/topicIcons/index.svg'),
  space: img('ria/images/topicIcons/space.svg'),
  admin: img('ria/images/topicIcons/administrationGlobal.svg'),
  back: img('ria/images/topicIcons/backArrow.svg'),
  help: img('ria/images/topicIcons/help.svg'),
  vmodel: img('icons/default/topicIcons/App_981-v-model.svg'),
}
/** Small (tree) icons. */
export const SMALL = {
  space: img('ria/images/topicIconsSmall/space.svg'),
  index: img('ria/images/topicIconsSmall/index.png'),
  richpage: img('ria/images/topicIconsSmall/richpage.png'),
  docSpec: E('document_specification.png'), docTest: E('document_test.png'), docRisk: E('document_risk.png'), docGeneric: E('document_generic.png'), docTask: E('document_task.png'),
}
export const docIcon = (docType?: string) => docType === 'testspec' ? SMALL.docTest : docType === 'risk' ? SMALL.docRisk : docType === 'requirements' ? SMALL.docSpec : docType === 'plan' ? SMALL.docTask : SMALL.docGeneric

export const LOGO = {
  app: img('ria/images/logos/repo_logo.png'),
  login: img('ria/images/logos/repo_login_logo.png'),
  siemens: img('ria/images/logos/small/logoSiemensWhite16.svg'),
  siemensClaim: img('ria/images/siemens-logo-layer-claim-white-rgb.svg'),
}
export const PORTAL = {
  settings: img('ria/images/portal/lite_settings_off.svg'), shortcut: img('ria/images/portal/lite_add_shortcut.svg'),
  logout: img('ria/images/portal/logout.svg'), account: img('ria/images/portal/user_account.svg'), manageShortcuts: img('ria/images/portal/manageShortcutsIcon.svg'),
  admin: img('ria/images/portal/administration.svg'), help: img('ria/images/portal/help.svg'), view: img('ria/images/portal/view.svg'), language: img('ria/images/portal/language.svg'),
  copilot: img('ria/images/portal/copilot.svg'), minimize: img('ria/images/portal/lite_minimize.svg'),
  avatar: img('icons/avatar/admin/avatar.png'), expandMore: img('ria/images/control/expand_morebutton.png'), collapseMore: img('ria/images/control/collapse_morebutton.png'),
}
export const ACT = (f: string) => img('ria/images/actions/' + f)
export const DLE = (f: string) => img('ria/images/dle/' + f)
