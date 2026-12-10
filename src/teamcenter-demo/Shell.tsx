import { useState, type ReactNode } from 'react'
import { Cmd, CmdBar, Icon, Lov, Popup, Tabs, TypeImg, cx, type CmdDef } from './ui'
import { Tpl } from './tpl'
import { POP_ALERTS, POP_ALERTS_CLS, POP_ALLTOOLS, POP_LAUNCHER, POP_LAUNCHER_CLS, POP_PROFILE, POP_PROFILE_CLS, POP_SETTINGS, PANEL_COPILOT, PANEL_DISCUSS } from './aw/tpl'
import { useNav } from './nav'
import { useStore } from './store'

const labelOf = (e: React.MouseEvent<HTMLElement>) => { const el = (e.target as HTMLElement).closest('[aria-label],[title],button,a,li') as HTMLElement | null; return el ? (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim() : '' }

// ---------------- left app bar (nav[aria-label="Left Appbar"]) ----------------
function LeftAppbar() {
  const { nav, back, prevTitle, route } = useNav()
  const [launcher, setLauncher] = useState<HTMLElement | null>(null)
  const [allTools, setAllTools] = useState(false)
  const loc = route.loc
  const v = (id: string, icon: string, label: string, onClick: () => void, sel = false): CmdDef => ({ id, icon, label, onClick, selected: sel })
  return <div className="flex-shrink sw-order-one">
    <nav className="sw-row h-12 aw-layout-fit" aria-label="Left Appbar">
      <div className="sw-column flex-auto global-navigation-toolbar">
        <div className="aw-app-logo aw-layout-fit"><Icon id="AW_In_App_icon_32px.svg" /></div>
        <CmdBar vertical className="sw-globalNavStickCommands" cmds={[
          { ...v('Awp0GoBack', 'cmdBackLHN', prevTitle || 'No previous location', () => back()), title: prevTitle || 'No previous location', disabled: !prevTitle },
          v('Awp0GoHome', 'cmdHomeLHN', 'Home', () => nav('home'), loc === 'home'),
        ]} />
        <CmdBar vertical className="aw-use-commandOverflow aw-layout-fill" anchor="aw_globalNavigationbar" cmds={[
          v('Awp0ShowRootFolders', 'cmdFolderCollection16', 'Explorer', () => nav('explorer'), loc === 'explorer'),
          v('AwSearchQueryBuilderNavigationCmd', 'cmdQueryBuilder16', 'Query Builder', () => nav('querybuilder'), loc === 'querybuilder'),
          v('Am0AccessManager', 'cmdAccessManager16', 'Access Manager', () => nav('access'), loc === 'access'),
          v('Awp0ClassificationManager', 'cmdClassificationManager16', 'Classification Manager', () => nav('classification'), loc === 'classification'),
          v('Awp0ManagePal', 'cmdAssignmentList16', 'Assignment Lists', () => nav('assignment'), loc === 'assignment'),
          v('Awp0WorkflowDesigner', 'cmdWorkflowDesigner16', 'Workflow Designer', () => nav('workflow'), loc === 'workflow'),
        ]} />
        <CmdBar vertical cmds={[{ ...v('Awp0Launcher', 'cmdLauncher', 'Launcher', () => { }), hideTitle: true, selected: !!launcher, onClick: e => setLauncher(launcher ? null : e.currentTarget) }]} />
      </div>
      <div className="sw-column flex-auto global-navigation">
        <aside id="globalNavigationSideNav" aria-label="Navigation Panel" className="sw-column aw-sidenav-layoutContainer aw-sidenav-float aw-sidenav-float-left aw-sidenav-rightBackground autoclose afx-accent-background sw-base invisible"><div className="sw-row justify-right unpinned" /></aside>
      </div>
    </nav>
    {launcher && <Popup anchor={launcher} onClose={() => setLauncher(null)} raw layoutClass={POP_LAUNCHER_CLS} fixed={{ bottom: 16, left: 68 }} onClick={e => {
      const l = labelOf(e); if (l.startsWith('All Tools')) { setAllTools(true); return } if (l.includes('Back')) { setAllTools(false); return }
      const map: Record<string, string> = { 'Access Manager': 'access', 'Query Builder': 'querybuilder', 'Classification Manager': 'classification', 'Assignment Lists': 'assignment', Explorer: 'explorer', 'Workflow Designer': 'workflow', Inbox: 'inbox', Changes: 'search?q=*&type=Changes', Favorites: 'explorer?uid=FAVORITES' }
      const k = Object.keys(map).find(k => l.startsWith(k)); if (k) { setLauncher(null); setAllTools(false); const [loc, qs] = map[k].split('?'); nav(loc, Object.fromEntries(new URLSearchParams(qs || ''))) }
    }}><Tpl html={allTools ? POP_ALLTOOLS : POP_LAUNCHER} /></Popup>}
  </div>
}

// ---------------- global header ----------------
const CATS = ['Any Category', 'Documents', 'Files', 'Parts']
function GlobalSearch({ expanded0 }: { expanded0: boolean }) {
  const { nav, route } = useNav()
  const [expanded, setExpanded] = useState(expanded0)
  const [q, setQ] = useState(route.loc === 'search' ? route.q.q || '' : '')
  const [cat, setCat] = useState(route.q.cat || 'Any Category')
  const go = () => { nav('search', { q: q.trim() || '*', ...(cat !== 'Any Category' ? { cat } : {}) }) }
  const box = <div className="aw-search-globalSearchBoxContainer aw-layout-flexRowContainer" role="search">
    <div className="aw-search-searchContainer aw-search-globalSearchContainer aw-widgets-droppable">
      <div className="aw-search-globalSearchElementsContainer">
        <div className="aw-search-globalSearchPreFilterWrapper"><div className="aw-search-searchPreFilterPanel1" />
          <div className="aw-search-searchPreFilterPanel2"><Lov name="Any Category" hideLabel value={cat} options={CATS} onChange={setCat} className="sw-hideLabelName" /></div></div>
        <div className="aw-search-globalSearchWrapper"><div><div><div className="aw-in-content-search-box"><div className="aw-uiwidgets-searchBoxContainer">
          <input className="aw-uiwidgets-searchBox" type="text" placeholder="Search" aria-label="" name="searchBox" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') go() }} autoFocus={!expanded0} />
          {q && <div className="aw-uiwidgets-searchBoxIcon aw-search-clearIcon" role="button" aria-label="Clear" onClick={() => setQ('')}><Icon id="cmdClose" /></div>}
          <div className="aw-uiwidgets-searchBoxIcon" role="button" aria-label="Search" onClick={go}><Icon id="cmdSearch" /></div>
        </div></div></div></div><div className="aw-global-search-popup-container" /></div>
        <div className="aw-flex-row"><div /><div className="aw-search-nlpSearchContainer"><div className="sw-sessionControls-header">
          <CmdBar cmds={[{ id: 'NLPSearchCommand', icon: 'cmdNaturalLanguageSearch16', label: 'Natural Language Search', hideTitle: true }]} />
        </div></div></div>
      </div>
    </div>
  </div>
  return <div className="aw-search-globalSearchWidgetContainer aw-globalSearch-align">
    {expanded ? box : <div className="aw-search-searchContainer sw-aria-border aw-search-searchIconViewContainer aw-search-searchPanelToggleIconContainer" role="button" aria-label="Search" tabIndex={0} onClick={() => setExpanded(true)}>
      <Icon id="cmdSearch" cls="aw-uiwidgets-searchBoxIcon aw-search-searchToggleButton aw-aria-border" />
    </div>}
  </div>
}

export type PushPanel = 'discuss' | 'copilot' | null
function SessionControls({ home, push, setPush }: { home: boolean; push: PushPanel; setPush: (p: PushPanel) => void }) {
  const { s, set } = useStore()
  const { nav } = useNav()
  const [pop, setPop] = useState<{ k: string; el: HTMLElement } | null>(null)
  const ac = s.activeChange ? s.objs[s.activeChange] : undefined
  const open = (k: string) => (e: React.MouseEvent<HTMLElement>) => setPop(pop?.k === k ? null : { k, el: e.currentTarget })
  return <div className="sw-flex-row flex-auto header-row-margin-bottom sw-sessionControls-header">
    <div className="aw-theme-separator aw-vertical-separator sw-sessionControls-elementsSeparator" />
    <div className="sw-flex-row flex-auto sw-siteInfoContainer">
      <div className="aw-widgets-chip base-button sw-sessionControls-element sw-changeContext-chip" role="button" aria-label={ac ? ac.id + '/' + ac.rev : 'No Active Change'} title={ac ? ac.id + '/' + ac.rev + ';1-' + ac.name : 'No Active Change'} aria-disabled="false" tabIndex={0} onClick={open('change')}>
        <Icon id="indicatorChipNotTrackingChanges24" cls="aw-widgets-chipIcon" /><div className="aw-widgets-chipLabel">{ac ? ac.id + '/' + ac.rev : 'No Active Change'}</div>
      </div>
      <span /><div className="aw-theme-separator aw-vertical-separator sw-sessionControls-elementsSeparator" />
    </div>
    <CmdBar noLabel className="sw-sessionControls-element sw-sessionControls-cmdBar" cmds={[
      home && { id: 'Awp0EditDynamicLayout', icon: 'cmdEdit', label: 'Edit Dashboard', hideTitle: true },
      { id: 'AwTcCopilot', icon: 'cmdCopilot', label: 'Copilot', hideTitle: true, selected: push === 'copilot', onClick: () => setPush(push === 'copilot' ? null : 'copilot') },
      { id: 'Ac0UniversalConversationCommand', icon: 'cmdConversationPanel', label: 'Discuss', hideTitle: true, selected: push === 'discuss', onClick: () => setPush(push === 'discuss' ? null : 'discuss') },
      { id: 'Awp0ShowAlertWithBubble', icon: 'cmdAlerts', label: 'Alerts', hideTitle: true, selected: pop?.k === 'alerts', onClick: open('alerts') },
      { id: 'Awp0ChangeTheme', icon: 'cmdMore', label: 'Settings', hideTitle: true, selected: pop?.k === 'settings', onClick: open('settings') },
    ]} />
    <div className="sw-row justify-center sw-popup-avatar aw-layout-fit sw-sessionControls-element">
      <button className="sw-avatar-generic sw-avatar-xxsmall" aria-label="Your Profile" type="button" onClick={open('profile')}><span className="sw-avatar-name sw-avatar-initials">i</span></button>
    </div>
    {pop?.k === 'profile' && <Popup anchor={pop.el} onClose={() => setPop(null)} raw align="right" layoutClass={POP_PROFILE_CLS} onClick={e => { const l = labelOf(e); if (l.includes('Sign Out')) { setPop(null); set(st => { st.loggedIn = false }); nav('') } }}><Tpl html={POP_PROFILE} /></Popup>}
    {pop?.k === 'settings' && <Popup anchor={pop.el} onClose={() => setPop(null)} raw align="right"><Tpl html={POP_SETTINGS} /></Popup>}
    {pop?.k === 'alerts' && <Popup anchor={pop.el} onClose={() => setPop(null)} raw align="right" layoutClass={POP_ALERTS_CLS}><Tpl html={POP_ALERTS} /></Popup>}
    {pop?.k === 'change' && <Popup anchor={pop.el} onClose={() => setPop(null)} align="left"><div className="aw-popup-command-bar sw-column" style={{ padding: 8, minWidth: 260 }}>
      <div className="sw-sectionTitle" style={{ marginBottom: 6 }}>Active Change</div>
      {Object.values(s.objs).filter(o => o.type === 'ChangeNoticeRevision' || o.type === 'ChangeRequestRevision').map(o => <div key={o.uid} className="aw-popup-command" role="menuitem" style={{ padding: '4px 0', cursor: 'pointer' }} onClick={() => { set(st => { st.activeChange = o.uid }); setPop(null) }}><TypeImg name={o.type === 'ChangeNoticeRevision' ? 'typeChangeNoticeRevision48.svg' : 'typeChangeRequestRevision48.svg'} cls="aw-base-icon" /> {o.id}/{o.rev};1-{o.name}</div>)}
      {s.activeChange && <div className="aw-popup-command" role="menuitem" style={{ padding: '6px 0', cursor: 'pointer' }} onClick={() => { set(st => { st.activeChange = undefined }); setPop(null) }}>Clear Active Change</div>}
    </div></Popup>}
  </div>
}

export function Header({ title, leaf, tabs, tab, onTab, home, push, setPush }: { title: string; leaf?: { icon: string }; tabs?: string[]; tab?: string; onTab?: (t: string) => void; home?: boolean; push: PushPanel; setPush: (p: PushPanel) => void }) {
  return <div className="aw-layout-defaultHeader aw-layout-nowrap sw-row">
    <header className="aw-layout-header clearfix sw-layout-header" role="banner">
      <div className="sw-column flex-auto">
        <div className="sw-row flex-auto sw-header-titleContainer">
          {leaf ? <div className="aw-layout-headerLeft aw-layout-flexRow"><div className="aw-layout-flexColumn aw-layout-headerContent"><div className="aw-layout-flexRowContainer aw-layout-locationTitlePanel">
            <div className="sw-leaf-parentContainer"><div className="sw-leafContainer"><div className="sw-leaf-modelIcon"><TypeImg name={leaf.icon} cls="aw-base-icon aw-type-icon" /></div>
              <div className="sw-breadcrumb-leaf aw-widgets-primaryCrumb" title={title}><div className="sw-row w-12"><h1>{title}</h1></div></div></div><div className="sw-leaf-cap" /></div>
          </div></div></div>
            : <div className="aw-layout-headerLeft aw-layout-flexRowContainer aw-layout-locationTitlePanel"><div className="aw-layout-flexColumnContainer" /><div className="aw-layout-flexColumn"><h1 className="aw-layout-locationTitle">{title}</h1></div></div>}
          <div className="sw-header-tabsContainer">{tabs && <div className="sw-row align-items-center flex-shrink"><Tabs tabs={tabs} active={tab || tabs[0]} onSelect={t => onTab?.(t)} /></div>}</div>
        </div>
      </div>
      <div className="aw-layout-flexRowContainer aw-header-searchView">
        <GlobalSearch expanded0={!!home} />
        <SessionControls home={!!home} push={push} setPush={setPush} />
        <div className="sw-logoContainer sw-logo-align"><div className="sw-logoImage"><Icon id="miscSiemensLogo" /></div></div>
      </div>
    </header>
  </div>
}

// ---------------- workarea header (breadcrumb row + main toolbar) ----------------
export function WorkHeader({ left, crumb, toolbar, header0 }: { left?: ReactNode; crumb?: ReactNode; toolbar?: ReactNode; header0?: ReactNode }) {
  return <div className="sw-flex-row sw-flex-workarea-header sw-workarea-header afx-accent-background sw-base">
    <div className="sw-flex-column sw-workarea-headerArea"><div className="sw-flex-row"><div className="sw-flex-column flex-auto">
      <div className="sw-flex-row sw-page-levelBar workarea-toolbar-breadcrumb-wrapper">
        {header0 && <div className="sw-row sw-flex-workarea-header0">{header0}<div className="aw-theme-separator aw-vertical-separator sw-leaf-separator" /></div>}
        <div className="sw-flex-column w-9 sw-flex-workarea-header1">{left ?? <div className="sw-column aw-layout-fit" />}</div>
        <div className="sw-flex-column sw-flex-workarea-header2 sw-flex-workarea-headerWithoutSelection">{crumb}</div>
        <div className="sw-flex-column sw-flex-workarea-header3"><nav className="sw-workarea-toolbar sw-column align-right aw-layout-infoCommandbar" aria-label="Main Toolbar">{toolbar}</nav></div>
      </div>
    </div></div></div>
  </div>
}
export function SelCrumb({ text }: { text: string }) {
  return <div className="sw-flex-row w-12 sw-flex-breadcrumb sw-flex-breadcrumb-primary-selection"><div className="sw-flex-row w-12 sw-flex-breadcrumb-content">
    <div className="sw-flex-breadcrumb-secondary-selection-txt aw-widgets-selectedCrumb sw-flex-breadcrumb-secondary-selection sw-primary-selected" title={text}>{text}</div>
  </div></div>
}
export const mainToolbarCmds = (o: { info?: () => void; openMenu?: (e: React.MouseEvent<HTMLElement>) => void; more?: (e: React.MouseEvent<HTMLElement>) => void; hasSel?: boolean }): (CmdDef | null)[] => [
  { id: 'Awp0ShowRelationsControls', icon: 'cmdRelatedObjects', label: 'Show Relations', hideTitle: true, disabled: !o.hasSel },
  { id: 'Awp0CopyGroup', icon: 'cmdCopy', label: 'Copy', hideTitle: true, disabled: !o.hasSel },
  { id: 'Awp0PasteGroup', icon: 'cmdPaste', label: 'Paste', hideTitle: true, disabled: true, dropdown: true },
  { id: 'Awp0ShareGroup', icon: 'cmdShare', label: 'Share', hideTitle: true, dropdown: true, disabled: !o.hasSel },
  { id: 'Awp0ObjectInfo', icon: 'cmdInfo16', label: 'Information', hideTitle: true, onClick: o.info, disabled: !o.hasSel },
  { id: 'Awp0ViewPanes', icon: 'cmdViewPanes', label: 'View Panes', hideTitle: true },
  { id: 'Awp0MoreCommands', icon: 'cmdMore', label: 'More Commands', hideTitle: true, onClick: o.more },
]

// ---------------- location frame ----------------
export function Location({ gateway, title, leaf, tabs, tab, onTab, workHeader, children, side, leftDialog }: { gateway?: boolean; title: string; leaf?: { icon: string }; tabs?: string[]; tab?: string; onTab?: (t: string) => void; workHeader?: ReactNode; children: ReactNode; side?: ReactNode; leftDialog?: ReactNode }) {
  const [push, setPush] = useState<PushPanel>(null)
  const { s } = useStore()
  return <div className="aw-layout-mainView afx-app-tcaw" id="main-view">
    <div className="sw-column awRoot">
      <div className="aw-layout-progressBarContainer"><div className="aw-layout-progressBar hide" role="progressbar" aria-label="Loading..."><div /></div></div>
      <nav className="aw-skip-to-main-container" aria-label="Skip To Main" tabIndex={-1}><a className="aw-skip-to-main" href="#" tabIndex={0} onClick={e => e.preventDefault()}><div className="aw-skip-to-main-text">Skip To Main</div></a></nav>
      <div className="sw-row flex-auto">
        <div className="sw-column flex-auto sw-order-two">
          <div className="sw-row flex-auto">
            <div className="aw-layout-flexColumn">
              <div className={cx('aw-layout-flexRowContainer aw-layout-flexbox aw-layout-locationPanel', gateway && 'aw-gateway-locationPanel', 'locationPanel aw-layout-flexColumn')}>
                <div className="sw-column aw-layout-nowrap flex-auto">
                  <Header title={title} leaf={leaf} tabs={tabs} tab={tab} onTab={onTab} home={gateway} push={push} setPush={setPush} />
                  <div className={gateway ? 'sw-row flex-auto aw-layout-nowrap aw-layout-subLocation afx-content-background sw-main' : 'sw-row h-9 aw-layout-nowrap aw-layout-subLocation afx-medium-background sw-main'}>
                    <div className={gateway ? 'sw-column aw-layout-nowrap flex-auto' : 'sw-column flex-auto aw-layout-nowrap'}>
                      <div className="aw-layout-defaultSublocation aw-layout-flexColumn">
                        {workHeader}
                        <div className="aw-layout-sublocationContainer sw-main">
                          <aside id="aw_navigation" aria-label="Command Panel" className="sw-column aw-sidenav-layoutContainer aw-sidenav-push aw-sidenav-transition aw-sidenav-rightBackground invisible"><div className="sw-row justify-right unpinned" /></aside>
                          <div className={cx('aw-layout-workarea', !!leftDialog && 'swf-inverse-dialogParent')}><div className="aw-layout-flexbox aw-workarea-basis"><main className="aw-layout-workareaMain">{children}</main></div>{leftDialog}</div>
                          {side}
                          <div className="aw-persistent-dialogStack" id="popup-container-stack"><div className="aw-task-bar" /></div>
                        </div>
                      </div>
                    </div>
                    {push && <div className="tcd-push" style={{ display: 'flex', flex: '0 0 auto' }} onClick={e => { if (labelOf(e) === 'Close') setPush(null) }}><Tpl html={push === 'discuss' ? PANEL_DISCUSS : PANEL_COPILOT} /></div>}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <footer className="aw-layout-fit" />
        </div>
        <LeftAppbar />
        <div className="flex-shrink sw-order-three"><div className="sw-flex-column justify-flex-end afx-static-size" style={{ width: '0.67em' }} /></div>
      </div>
    </div>
    {s && null}
  </div>
}

export { Cmd }
