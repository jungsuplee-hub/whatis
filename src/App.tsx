import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
const OpsSW=lazy(()=>import('./OpsSW'))
const PolarionOperations=lazy(()=>import('./PolarionOperations'))
const TeamcenterHandover=lazy(()=>import('./TeamcenterHandover'))
const PolarionHandover=lazy(()=>import('./PolarionHandover'))
const TeamcenterSiteHandover=lazy(()=>import('./TeamcenterSiteHandover'))
const TeamcenterCustomerDemo=lazy(()=>import('./teamcenter-demo/TeamcenterDemo'))
const PolarionUserDemo=lazy(()=>import('./PolarionUserDemo'))
const ComputerAtlas=lazy(()=>import('./ComputerAtlas'))
const Course=lazy(()=>import('./course/Shell'))
const PracticeLab=lazy(()=>import('./PracticeLab'))
const Now=lazy(()=>import('./now/Now'))
import type { Area } from './data'
import { viewIds } from './course/meta'
import './editorial.css'
import './home-polish.css'
import './mobile-clarity.css'
import './siemens-navigation.css'

type Route = {area: Area|'computer'|'now'; page:'home'|'category'|'topic'|'saved'|'tc-demo'|'polarion-demo'|'lab'|'siemens-old'|'teamcenter'|'ops-sw'|'opcenter'|'opcenter-ai'|'opcenter-lab'|'opcenter-dm'|'polarion-ops'|'pl-handover'|'tc-site-handover'|'tc-ops'|'tc-architecture'|'old';id?:string;detail?:boolean}
const courseIds=viewIds('general')
const compIds=viewIds('computer')
const routeFromHash = ():Route => {
  const paths=decodeURIComponent(window.location.hash.slice(1)).split('/').filter(Boolean)
  if(paths[0]==='now')return {area:'now',page:'home',id:paths.slice(1).join('/')||undefined}
  if(paths[0]==='computer'){
    if(paths[1]==='lab')return {area:'computer',page:'lab',id:paths[2]}
    if(paths[1]==='old')return {area:'computer',page:'old'}
    if(paths[1]==='chapter'&&paths[2])return {area:'computer',page:'category',id:paths[2]}
    if(paths[1]&&compIds.includes(paths[1]))return {area:'computer',page:'home',id:paths[1]}
    if(paths[1])return {area:'computer',page:'topic',id:paths[1]}
    return {area:'computer',page:'home'}
  }
  if(paths[0]==='siemens'&&paths[1]==='ops-sw')return {area:'siemens',page:'ops-sw',id:paths[2]||'overview'}
  // Old procedure links in the Word and PDF handovers now open the complete handbook.
  if(paths[0]==='siemens'&&paths[2]==='procedures'){
    if(['teamcenter','teamcenter-handover'].includes(paths[1]))return {area:'siemens',page:'tc-site-handover'}
    if(['polarion','polarion-handover','handover'].includes(paths[1]))return {area:'siemens',page:'pl-handover'}
  }
  if(paths[0]==='siemens'&&paths[1]==='teamcenter-handover')return {area:'siemens',page:'tc-site-handover',id:paths[2]}
  if(paths[0]==='siemens'&&paths[1]==='teamcenter'&&['guide','atlas'].includes(paths[2]))return {area:'siemens',page:'tc-site-handover'}
  if(paths[0]==='siemens'&&paths[1]==='teamcenter'&&paths[2])return {area:'siemens',page:'tc-ops',id:paths[2]}
  if(paths[0]==='siemens'&&paths[1]==='teamcenter')return {area:'siemens',page:'tc-site-handover'}
  if(paths[0]==='siemens'&&paths[1]==='opcenter'&&paths[2]==='dm')return {area:'siemens',page:'opcenter-dm'}
  if(paths[0]==='siemens'&&paths[1]==='opcenter'&&paths[2]==='lab')return {area:'siemens',page:'opcenter-lab'}
  if(paths[0]==='siemens'&&paths[1]==='opcenter'&&paths[2]==='ai')return {area:'siemens',page:'opcenter-ai'}
  if(paths[0]==='siemens'&&paths[1]==='opcenter')return {area:'siemens',page:'opcenter'}
  if(paths[0]==='siemens'&&(paths[1]==='old'||paths[1]==='flows'))return {area:'siemens',page:'pl-handover'}
  if(paths[0]==='siemens'&&paths[1]==='ops'&&paths[2]==='print')return {area:'siemens',page:'pl-handover'}
  if(paths[0]==='siemens'&&paths[1]==='ops'&&paths[2])return {area:'siemens',page:'polarion-ops',id:paths[2]}
  if(paths[0]==='siemens'&&(paths[1]==='handover'||paths[1]==='polarion-handover'))return {area:'siemens',page:'pl-handover',id:paths[2]}
  if(paths[0]==='siemens'&&paths[1]==='polarion'&&paths[2]==='guide')return {area:'siemens',page:'pl-handover'}
  if(paths[0]==='siemens'&&paths[1]==='polarion')return {area:'siemens',page:'pl-handover',id:paths[2]}
  if(paths[0]==='siemens'&&paths[1]==='teamcenter-demo')return {area:'siemens',page:'tc-demo'}
  if(paths[0]==='siemens'&&paths[1]==='polarion-demo')return {area:'siemens',page:'polarion-demo'}
  if(paths[0]==='siemens')return {area:'siemens',page:'pl-handover'}
  return {area:'general',page:'home',id:paths[0]==='general'&&courseIds.includes(paths[1]||'')?paths[1]:undefined}
}
const hashFor = (r:Route) => r.area==='general'||r.area==='now'?'#'+r.area+(r.id?'/'+r.id:''):'#'+r.area+(r.area==='computer'&&r.page==='home'?(r.id?'/'+r.id:''):r.page==='old'&&r.area==='computer'?'/old':r.page==='topic'?'/'+r.id:r.page==='category'?'/'+(r.area==='computer'?'chapter':'category')+'/'+r.id:r.page==='saved'?'/saved':r.page==='lab'?'/lab'+(r.id?'/'+r.id:''):r.page==='tc-demo'?'/teamcenter-demo/':r.page==='polarion-demo'?'/polarion-demo':r.page==='teamcenter'?'/teamcenter/guide':r.page==='tc-architecture'?'/teamcenter/atlas':r.page==='tc-ops'?'/teamcenter/'+r.id:r.page==='ops-sw'?'/ops-sw/'+(r.id||'overview'):r.page==='opcenter-dm'?'/opcenter/dm':r.page==='opcenter-lab'?'/opcenter/lab':r.page==='opcenter-ai'?'/opcenter/ai':r.page==='opcenter'?'/opcenter':r.page==='siemens-old'?'/old':r.page==='polarion-ops'?'/ops/'+r.id:r.page==='pl-handover'?(r.id?'/polarion-handover/'+r.id:'/polarion'):r.page==='tc-site-handover'?(r.id?'/teamcenter-handover/'+r.id:'/teamcenter'):r.area==='siemens'&&r.page==='home'?'/polarion/guide':'')
function OpcenterPresales({ai=false,lab=false,dm=false}:{ai?:boolean;lab?:boolean;dm?:boolean}){
  const frame=useRef<HTMLIFrameElement>(null)
  useEffect(()=>{
    const el=frame.current
    if(!el)return
    if(lab){
      const resizeLab=()=>{el.style.height=Math.max(300,window.innerHeight-el.getBoundingClientRect().top-8)+'px'}
      resizeLab()
      window.addEventListener('resize',resizeLab)
      return ()=>window.removeEventListener('resize',resizeLab)
    }
    let observer:ResizeObserver|undefined
    const resize=()=>{
      observer?.disconnect()
      const doc=el.contentDocument
      if(!doc?.body)return
      const update=()=>{el.style.height=Math.ceil(doc.body.getBoundingClientRect().height)+'px'}
      update()
      observer=new ResizeObserver(update)
      observer.observe(doc.body)
    }
    el.addEventListener('load',resize)
    if(el.contentDocument?.readyState==='complete')resize()
    return ()=>{el.removeEventListener('load',resize);observer?.disconnect()}
  },[])
  return <iframe ref={frame} className={"opcenter-presales-frame"+(lab?" opcenter-lab-frame":"")} allowFullScreen src={dm?"./mes/dm/?embed=1&v=957aa12":lab?"./mes/?embed=1":ai?"./mes/ai/?embed=1":"./mes/presales/?embed=1"} title={dm?"Siemens DM 고객 소개":lab?"MES 실습 연구실":ai?"Opcenter AI Deep Dive":"Opcenter Presales Field Guide"}/>
}

function App(){
  const [route,setRoute]=useState<Route>(routeFromHash)
  useEffect(()=>{
    const retired = new Set(['#siemens/old','#siemens/flows','#siemens/polarion/guide','#siemens/ops/print','#siemens/teamcenter/guide','#siemens/teamcenter/atlas'])
    const normalize=()=>{
      const hash=window.location.hash.replace(/\/$/,'')
      if(retired.has(hash)||/^#siemens\/(?:teamcenter(?:-handover)?|polarion(?:-handover)?|handover)\/procedures$/.test(hash))window.history.replaceState(null,'',hashFor(routeFromHash()))
    }
    normalize()
    window.addEventListener('hashchange',normalize)
    return()=>window.removeEventListener('hashchange',normalize)
  },[])
  const navigate=(r:Route)=>{
    setRoute(r)
    if(window.location.hash!==hashFor(r))window.location.hash=hashFor(r)
    window.scrollTo({top:0,behavior:'instant'})
  }
  const home=()=>navigate({area:'general',page:'home'})
  const computerHome=()=>navigate({area:'computer',page:'home'})
  const computerOld=()=>navigate({area:'computer',page:'old'})
  const computerLab=(topicId?:string)=>{
    if(topicId)try{sessionStorage.setItem('whatis:practice:entry:computer',topicId)}catch{/* browser storage disabled */}
    navigate({area:'computer',page:'lab',id:topicId})
  }
  const computerTopic=(id:string)=>navigate({area:'computer',page:'topic',id})
  const computerChapter=(id:string)=>navigate({area:'computer',page:'category',id})
  useEffect(()=>{
    const fn=()=>{setRoute(routeFromHash());window.scrollTo({top:0,behavior:'instant'})}
    window.addEventListener('hashchange',fn)
    return()=>window.removeEventListener('hashchange',fn)
  },[])
  useEffect(()=>{if(route.area!=='siemens')return;document.title='whatis. — 어렵지 않은 기술 이야기'},[route.area])
  useEffect(()=>{
    const handler=(e:KeyboardEvent)=>{
      const active=e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement
      if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!active)){
        const ops=document.getElementById('ops-sw-search')||document.getElementById('teamcenter-ops-search')||document.getElementById('polarion-ops-search')||document.getElementById('polarion-handover-search')||document.getElementById('teamcenter-site-handover-search');if(ops instanceof HTMLInputElement){e.preventDefault();ops.focus();ops.select()}
      }
    }
    document.addEventListener('keydown',handler)
    return()=>document.removeEventListener('keydown',handler)
  },[])

  if(route.area==='siemens'&&route.page==='tc-demo')return <Suspense fallback={<div className="computer-page-loading" role="status">Loading Teamcenter…</div>}><TeamcenterCustomerDemo onBack={()=>navigate({area:'siemens',page:'tc-site-handover'})}/></Suspense>

  return <div className="new-app">
    <header className={'site-header'+(route.area==='siemens'?' site-header-siemens':'')}>
      <div className="header-inner">
        <button type="button" className="site-brand" onClick={home} aria-label="WHATIS 첫 화면">whatis<span>.</span></button>
        <nav className="site-nav" aria-label="주제별 메뉴">
          <button type="button" className={route.area==='general'?'active':''} onClick={home}>일반 AI</button>
          <button type="button" className={route.area==='now'?'active':''} onClick={()=>navigate({area:'now',page:'home'})}>요즘 AI</button>
          <button type="button" className={route.area==='computer'?'active':''} onClick={computerHome}>컴퓨터 구조</button>
          <button type="button" className={route.area==='siemens'?'active':''} onClick={()=>navigate({area:'siemens',page:'ops-sw',id:'overview'})}>Siemens</button>
        </nav>
        <div className="header-actions">
          {route.area!=='general'&&route.area!=='now'&&!(route.area==='computer'&&!['old','topic','category'].includes(route.page))&&<button type="button" aria-label={route.area==='computer'?'컴퓨터 기술 검색':route.area==='siemens'?(route.page==='ops-sw'?'Ops-SW 제품 검색':route.page.startsWith('tc-')||route.page==='teamcenter'?'Teamcenter 운영 가이드 검색':'Polarion 운영 가이드 검색'):'AI 기술 검색'} className="header-icon" onClick={()=>{if(route.area==='computer'){computerOld();window.setTimeout(()=>document.getElementById('computer-tech-search')?.focus(),90)}else if(route.area==='siemens'){if(route.page==='ops-sw'){navigate({area:'siemens',page:'ops-sw',id:'portfolio'});window.setTimeout(()=>document.getElementById('ops-sw-search')?.focus(),250);return}if(route.page==='pl-handover'){document.getElementById('polarion-handover-search')?.focus();return}if(route.page==='tc-site-handover'){document.getElementById('teamcenter-site-handover-search')?.focus();return}const tc=route.page.startsWith('tc-')||route.page==='teamcenter';navigate({area:'siemens',page:tc?'tc-site-handover':'pl-handover'});window.setTimeout(()=>document.getElementById(tc?'teamcenter-site-handover-search':'polarion-handover-search')?.focus(),250)}}}><Search size={20}/></button>}
        </div>
      </div>
      {route.area==='siemens'&&<nav className="siemens-subnav" aria-label="Siemens 제품 메뉴">
        <button type="button" className={route.page==='ops-sw'?'active':''} aria-current={route.page==='ops-sw'?'page':undefined} onClick={()=>navigate({area:'siemens',page:'ops-sw',id:'overview'})}>Ops-SW</button>
        <button type="button" className={['teamcenter','tc-ops','tc-architecture','tc-demo','tc-site-handover'].includes(route.page)?'active':''} aria-current={['teamcenter','tc-ops','tc-architecture','tc-demo','tc-site-handover'].includes(route.page)?'page':undefined} onClick={()=>navigate({area:'siemens',page:'tc-site-handover'})}>Teamcenter</button>
        <button type="button" className={['home','polarion-ops','polarion-demo','pl-handover','siemens-old'].includes(route.page)?'active':''} aria-current={['home','polarion-ops','polarion-demo','pl-handover','siemens-old'].includes(route.page)?'page':undefined} onClick={()=>navigate({area:'siemens',page:'pl-handover'})}>Polarion</button>
        <button type="button" className={['opcenter','opcenter-ai','opcenter-lab','opcenter-dm'].includes(route.page)?'active':''} aria-current={['opcenter','opcenter-ai','opcenter-lab','opcenter-dm'].includes(route.page)?'page':undefined} onClick={()=>navigate({area:'siemens',page:'opcenter'})}>Opcenter</button>
      </nav>}
    </header>
    <main className={'site-main'+(route.page==='home'&&route.area!=='siemens'?' full':'')}>
      {route.area==='siemens'&&route.page==='ops-sw'&&<Suspense fallback={<div className="computer-page-loading" role="status">Ops-SW 학습 화면을 준비하고 있습니다.</div>}><OpsSW view={route.id}/></Suspense>}
      {route.page==='home'&&route.area==='general'&&<Suspense fallback={<div className="computer-page-loading" role="status">강의를 준비하고 있습니다.</div>}><Course track="general" view={route.id} onNavigate={id=>navigate({area:'general',page:'home',id})} more={<><button type="button" onClick={()=>navigate({area:'now',page:'home'})}><b>오늘의 AI 뉴스</b><span>서버가 매일 모아 정리하는 소식</span></button><button type="button" onClick={()=>navigate({area:'now',page:'home',id:'services'})}><b>AI 서비스 찾기</b><span>노래, 영상, 회의록. 하고 싶은 일로 골라요</span></button></>}/></Suspense>}
      {route.area==='now'&&<Suspense fallback={<div className="computer-page-loading" role="status">요즘 AI 소식을 준비하고 있습니다.</div>}><Now id={route.id} go={id=>navigate({area:'now',page:'home',id})} lesson={id=>navigate({area:'general',page:'home',id})}/></Suspense>}
      {route.page==='lab'&&route.area==='computer'&&<Suspense fallback={<div className="computer-page-loading" role="status">컴퓨터 구조 실습 연구실을 준비하고 있습니다.</div>}><PracticeLab domain="computer" startId={route.id} onBack={computerHome}/></Suspense>}
      {(route.page==='home'||route.page==='polarion-ops')&&route.area==='siemens'&&<Suspense fallback={<div className="computer-page-loading" role="status">Polarion 운영 가이드를 준비하고 있습니다.</div>}><PolarionOperations documentId={route.page==='polarion-ops'?route.id:undefined} onNavigate={id=>navigate(id&&id!=='print'?{area:'siemens',page:'polarion-ops',id}:{area:'siemens',page:'pl-handover'})} onDemo={()=>navigate({area:'siemens',page:'polarion-demo'})} onHandover={()=>navigate({area:'siemens',page:'pl-handover'})}/></Suspense>}
      {route.page==='pl-handover'&&route.area==='siemens'&&<Suspense fallback={<div className="computer-page-loading" role="status">Polarion 인수인계 자료를 준비하고 있습니다.</div>}><PolarionHandover id={route.id} onNavigate={id=>navigate({area:'siemens',page:'pl-handover',id})} onDemo={()=>navigate({area:'siemens',page:'polarion-demo'})}/></Suspense>}
      {['teamcenter','tc-ops'].includes(route.page)&&route.area==='siemens'&&<Suspense fallback={<div className="computer-page-loading" role="status">Teamcenter 운영 가이드를 준비하고 있습니다.</div>}><TeamcenterHandover id={route.page==='tc-ops'?route.id:undefined} onNavigate={id=>navigate(id?{area:'siemens',page:'tc-ops',id}:{area:'siemens',page:'tc-site-handover'})} onDemo={()=>navigate({area:'siemens',page:'tc-demo'})} onSiteHandover={()=>navigate({area:'siemens',page:'tc-site-handover'})}/></Suspense>}
      {route.page==='tc-site-handover'&&route.area==='siemens'&&<Suspense fallback={<div className="computer-page-loading" role="status">Teamcenter 인수인계 자료를 준비하고 있습니다.</div>}><TeamcenterSiteHandover id={route.id} onNavigate={id=>navigate({area:'siemens',page:'tc-site-handover',id})} onDemo={()=>navigate({area:'siemens',page:'tc-demo'})}/></Suspense>}
      {['opcenter','opcenter-ai','opcenter-lab','opcenter-dm'].includes(route.page)&&route.area==='siemens'&&<>
        <nav className="opcenter-subnav" aria-label="Opcenter 학습 메뉴">
          <button className={route.page==='opcenter'?'active':''} aria-current={route.page==='opcenter'?'page':undefined} onClick={()=>navigate({area:'siemens',page:'opcenter'})}>Presales 종합 가이드</button>
          <button className={route.page==='opcenter-ai'?'active':''} aria-current={route.page==='opcenter-ai'?'page':undefined} onClick={()=>navigate({area:'siemens',page:'opcenter-ai'})}>AI 심화 가이드</button>
          <button className={route.page==='opcenter-lab'?'active':''} aria-current={route.page==='opcenter-lab'?'page':undefined} onClick={()=>navigate({area:'siemens',page:'opcenter-lab'})}>MES 실습</button>
          <button className={route.page==='opcenter-dm'?'active':''} aria-current={route.page==='opcenter-dm'?'page':undefined} onClick={()=>navigate({area:'siemens',page:'opcenter-dm'})}>DM 고객 소개</button>
        </nav><OpcenterPresales key={route.page} ai={route.page==='opcenter-ai'} lab={route.page==='opcenter-lab'} dm={route.page==='opcenter-dm'}/>
      </>}
      {route.page==='polarion-demo'&&route.area==='siemens'&&<Suspense fallback={<div className="computer-page-loading" role="status">Polarion 학습 화면을 준비하고 있습니다.</div>}><PolarionUserDemo onBack={()=>navigate({area:'siemens',page:'pl-handover'})}/></Suspense>}
      {route.area==='computer'&&['old','topic','category'].includes(route.page)&&<><div style={{display:'flex',flexWrap:'wrap',gap:'8px 14px',alignItems:'center',justifyContent:'center',padding:'10px 16px',background:'#fdf0cf',color:'#4b3500',fontSize:14,borderBottom:'1px solid #e3d9a8'}}><span>이전 버전 화면입니다. 새로 정리한 코스가 따로 있어요.</span><button type="button" style={{minHeight:36,padding:'4px 14px',border:'1px solid #242821',borderRadius:8,background:'#242821',color:'#fff',font:'inherit',fontWeight:600,cursor:'pointer'}} onClick={computerHome}>새 코스로 가기</button></div><Suspense fallback={<div className="computer-page-loading" role="status">컴퓨터 구조 학습 화면을 준비하고 있습니다.</div>}><ComputerAtlas view={route.page==='category'?'chapter':route.page==='topic'?'topic':'home'} id={route.id} onTopic={computerTopic} onChapter={computerChapter} onHome={computerOld} onLab={computerLab}/></Suspense></>}
      {route.area==='computer'&&route.page==='home'&&<Suspense fallback={<div className="computer-page-loading" role="status">강의를 준비하고 있습니다.</div>}><Course track="computer" view={route.id} onNavigate={id=>navigate({area:'computer',page:'home',id})} more={<><button type="button" onClick={()=>computerLab()}><b>실습 연구실</b><span>명령을 직접 넣어 보는 연습 문제</span></button><button type="button" onClick={computerOld}><b>이전 화면</b><span>8개 장, 27개 이야기로 된 옛 버전</span></button></>}/></Suspense>}
    </main>
    <footer className="site-footer"><span>whatis. <i>알수록 가까워지는 기술</i></span><span>기술을 눈으로 이해하는 인터랙티브 학습</span></footer>
  </div>
}

export default App
