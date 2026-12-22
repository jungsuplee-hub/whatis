// Sol M1. Schematic figures use the fictional quantities in dm-story.ts.
const ink='#183f50', teal='#007b76', gold='#e69b31', red='#c24f38', pale='#e5f3f2'
const path=(d,c=ink,w=3)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>'
const box=(x,y,w,h,c=pale,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const label=(x,y,t,c=ink,s=19)=>'<text x="'+x+'" y="'+y+'" font-size="'+s+'" font-weight="700" fill="'+c+'" text-anchor="middle">'+t+'</text>'
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const place=(x,y,f,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+f+'</g>'
const gear=dot(0,0,48,ink)+dot(0,0,43,'#a4c6ca')+dot(0,0,39,'#365c6a')+repeat(12,i=>'<g transform="rotate('+i*30+')">'+box(-5,-36,10,14,'#d8e9ec',2)+'</g>')+dot(0,0,22,teal)+dot(0,0,14,'#bcd8dc')+dot(0,0,8,ink)
const motor=path('M8 -32 Q36 -62 57 -49',ink,5)+box(-32,-43,66,86,ink,19)+repeat(6,i=>box(-26+i*10,-42,5,84,'#507988',2))+place(-22,0,gear)+box(26,-16,9,32,gold)
const pcb=box(-48,-35,96,70,teal)+repeat(5,i=>path('M-43 '+(i*12-24)+' h16 l8 7 H24','#8fcabd',2)+dot(34,i*12-24,3,gold))+box(-17,-17,33,34,ink)+repeat(6,i=>box(-14+i*5,-21,2,5,'white',0))
const clip=path('M-45 14 H46',gold,12)+path('M-33 -24 V15 Q-33 30 -21 30 H21 Q33 30 33 15 V-24',ink,12)+box(-40,-27,80,13,teal)
const locked=clip+box(-21,-23,42,5,'white',1)
const cover=dot(0,0,44,'#93aeb8')+dot(0,0,39,'#d6e4e9')+dot(0,0,16,ink)+repeat(6,i=>dot(31*Math.cos(i*Math.PI/3),31*Math.sin(i*Math.PI/3),4,ink))
const tick=dot(0,0,34,teal)+path('M-17 0l12 12 23 -26','white',7)
const alert=dot(0,0,34,'#ffe1d6')+path('M-11 -11L11 11 M-11 11L11 -11',red,7)
const report=box(-34,-41,68,82,'#d8e9ed')+box(-18,-44,36,10,ink)+repeat(3,i=>path('M-22 '+(i*19-18)+'l4 4 7 -9',teal)+box(-3,i*19-20,26,4,ink))
const station=box(-48,18,96,9,ink)+path('M-39 27v14 M39 27v14',ink,7)+box(-40,-36,80,52,'#c3dce0')+box(-34,-29,68,37,'white')+place(0,-9,motor,.32)
const robot=box(-48,30,50,10,ink)+path('M-25 27L-32 -15L13 -35L36 -10',gold,14)+dot(-32,-15,10,ink)+dot(13,-35,10,ink)+path('M29 5L28 -5H46V5')
const clock=dot(0,0,39,ink)+dot(0,0,34,'white')+path('M0 -25 V0L18 12',teal,5)
const parcel=box(-37,-33,74,66,'#eab56c')+box(-7,-33,14,66,'#ffda9a',0)+box(6,7,25,17,'white')+repeat(6,i=>box(9+i*3,10,1,10,ink))
const code=t=>box(-52,-27,104,54,pale)+label(0,8,t,teal,24)
const drill=box(-45,20,90,14,'#96b3c0')+box(-17,-42,34,25,ink)+path('M0 -17V18',teal,10)+repeat(3,i=>path('M-5 '+(i*9-13)+'l10 6','white',2))
const queue=repeat(3,i=>place(0,i*29-28,motor,.29))
const point=x=>pcb+dot(x,0,9,'white')+dot(x,0,6,gold)+path('M'+x+' -48v36',ink,4)
const cross=path('M-45 -36L40 36 M40 -36L-45 36',red,5)
const bars=box(-46,-31,92,62,pale)+box(-40,-24,56,14,teal)+box(-6,-6,46,14,gold)+box(-40,12,34,14,ink)
const wave=path('M-50 0h14l7 -12 9 28 9 -52 12 71 10 -51 8 24 9 -8H50',red,4)
const arm=x=>place(-8,0,robot,.85)+box(x,-14,13,57,teal,2)
const hole=x=>box(-48,-15,96,51,'#c6d9df')+path('M-43 27H43',gold,7)+dot(x,6,12,ink)+dot(x,6,5,'white')+path('M-18 -27H18 M-18 -33v12 M18 -33v12',teal,2)
const rows=[
 ['출하 기준 확인',motor,'솔 M1',code('100대'),'주문 수량',clock,'금 16시'],
 ['부품 변경 이력',motor,'시제품',pcb,'기판 변경',clip,'클립 유지'],
 ['클립 고정 구멍 이동',hole(-18),'기존 위치',code('3 mm'),'이동량',hole(18),'변경 위치'],
 ['검사 핀 접근 경로',point(-29),'기존 검사점',clip,'클립 간섭',point(34),'새 검사점'],
 ['동시 적용할 부품',cover,'새 덮개',pcb,'새 기판',locked,'클립'],
 ['첫 덮개 가공',cover,'승인 형상',drill,'드릴 가공',report,'위치 측정'],
 ['기판 제조 자료 대조',pcb,'부품 배치',report,'참조번호',point(34),'검사 좌표'],
 ['조립 순서 변경',locked,'클립 먼저',pcb,'기판 장착',motor,'조립 완료'],
 ['클립 잠금 판정',clip,'미체결',locked,'흰 선 확인',tick,'체결 완료'],
 ['작업대별 분담',station,'작업대 2',locked,'클립 체결',pcb,'다음 자리'],
 ['자재 동선 분리',cross,'경로 교차',box(-36,-36,72,72,ink)+repeat(3,i=>box(-30,i*21-29,60,15,'#bdd8d9')),'선반 재배치',path('M-42 -18H42l-9 -9 M42 18H-42l9 9',teal,6),'동선 분리'],
 ['복귀 경로 검증',arm(18)+dot(22,-8,8,red),'선반 간섭',arm(42),'간격 확보',clock,'주기 측정'],
 ['검사 대기열 줄이기',queue,'검사 대기',station,'기존 검사기',place(0,-24,station,.48)+place(0,24,station,.48),'예비기 추가'],
 ['납기에서 역산',clock,'금 16시',bars,'교정 제외',report,'작업 배정'],
 ['클립 가용 수량',code('100 − 1'),'보류 제외',code('99 + 1'),'다른 로트',code('100개'),'불출 가능'],
 ['같은 클립의 코드 변환',code('CL-03'),'창고 코드',locked,'로트 유지',code('003'),'현장 코드'],
 ['첫 기판 검사',pcb,'부품 실장',point(34),'핀 접촉',tick,'검사 통과'],
 ['지연 원인 확인',clock,'장비 정지',code('12분'),'정지 시간',report,'청소 기록'],
 ['모터 생산 이력',locked,'자재 등록',motor,'71번째',alert,'검사 보류'],
 ['동일 제품의 기록 비교',wave,'소음 불합격',code('71번'),'제품 대조',tick,'토크 정상'],
 ['공급기 이벤트 추적',code('11:47'),'공급 정지',clip,'자재 교체',station,'재가동'],
 ['체결 신호와 현물 대조',tick,'토크 정상',clip,'흰 선 없음',alert,'잠금 미완료'],
 ['재작업 이력 연결',motor,'71번째',locked,'다시 체결',tick,'재검사 합격'],
 ['남은 검사 물량',code('71대'),'합격 완료',code('29대'),'잔량 배정',clock,'금 15:10'],
 ['출하 마감 대조',motor,'합격 100대',parcel,'포장 100대',code('0대'),'미출하 잔량']
]

function diagram(i){
 const [title,...cells]=rows[i]
 const arrow=path('M-12 0H12l-6 -6M12 0l-6 6','#77999c',2.5)
 const caption=[title,cells[1],cells[3],cells[5]].join(' · ')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 206" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui,sans-serif">'+box(0,0,420,206,'#fff',12)+box(0,0,420,45,ink,0)+place(28,23,motor,.32)+label(73,29,'솔 M1','#fff',17)+label(258,29,title,'white',19)+repeat(3,j=>place(71+j*139,111,cells[j*2])+label(71+j*139,185,cells[j*2+1],ink,18))+(i===4?'':place(140,111,arrow)+place(279,111,arrow))+'</svg>'
 const figure=document.createElement('figure')
 figure.className='sol-m1-diagram'
 figure.style.cssText='margin:16px 0 0;overflow:hidden;border-radius:9px;background:white;border:1px solid #cee2de'
 const img=new Image(420,206)
 img.alt=caption
 img.style.cssText='display:block;width:100%;height:auto'
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 const tag=document.createElement('figcaption')
 tag.textContent='실무 설명용 도해 · 가상 사례'
 tag.style.cssText='font-size:12px;padding:5px 10px;color:#496367;border-top:1px solid #e1eeed'
 figure.append(img,tag)
 return figure
}
function mount(root){
 root.querySelectorAll('.dm-pages article[data-scene] .dm-work').forEach(work=>{
  const i=Number(work.closest('article').dataset.scene)
  if(rows[i]&&!work.querySelector('.sol-m1-diagram'))work.querySelector('dl')?.before(diagram(i))
 })
 root.querySelectorAll('.dm-screen figcaption strong').forEach(s=>{
  if(!s.querySelector('.capture-label')){
   const label=document.createElement('span')
   label.className='capture-label'
   label.textContent='실제 화면 캡처 · '
   s.prepend(label)
  }
 })
}
mount(document)
new MutationObserver(records=>{
 if(records.some(r=>Array.from(r.addedNodes).some(el=>el.nodeType===1&&(el.matches('.dm-reader,.dm-pages,.dm-work,.dm-screen')||el.querySelector('.dm-work,.dm-screen')))))mount(document)
}).observe(document.body,{subtree:true,childList:true})
