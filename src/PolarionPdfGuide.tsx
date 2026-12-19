import { useState } from 'react'
import { ArrowRight, ChevronDown, Search } from 'lucide-react'
import { topics } from './polarion-handover-data'
import { pdfFolders, pdfRanges } from './polarion-pdf-data'
import './polarion-pdf.css'

const path = '#siemens/polarion-handover/'
const titles = new Map(topics.map(t => [t.id, t.title]))
const library = pdfFolders.map(({ folder, files }) => ({
  folder,
  files: files.map(f => ({
    ...f,
    key: folder + '/' + f.no,
    text: [folder, f.no, f.name, ...f.notes.map(n => n[1])].join(' ').toLowerCase(),
  })),
}))

export default function PolarionPdfGuide({ search }: { search?: string }) {
  const [folder, setFolder] = useState('')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(new Set<string>())
  const tokens = (search ?? query).trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = library.filter(g => !folder || g.folder === folder).map(g => ({
    ...g, files: g.files.filter(f => tokens.every(word => f.text.includes(word))),
  })).filter(g => g.files.length)
  const found = matches.flatMap(g => g.files)
  const open = found.every(f => expanded.has(f.key))
  const toggle = (key: string) => setExpanded(prev => {
    const next = new Set(prev)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return next
  })
  if (search && !found.length) return null
  return <section className="pl-pdf" aria-label="PDF 자료별 요약">
    {search ? <h2>PDF 자료별 검색 결과</h2> : <div className="pl-pdf-filters">
      <select value={folder} onChange={e => setFolder(e.target.value)} aria-label="PDF 폴더">
        <option value="">전체 폴더 ({library.length})</option>
        {library.map(g => <option key={g.folder} value={g.folder}>{g.folder} ({g.files.length})</option>)}
      </select>
      <label><Search size={17} aria-hidden="true" />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)}
          placeholder="번호, 제목, 요약 검색" aria-label="PDF 요약 검색" />
      </label>
    </div>}
    <div className="pl-pdf-tools">
      <strong role="status">{matches.length}개 폴더 · PDF {found.length}개</strong>
      {!search && (query || folder) && <button type="button" onClick={() => { setFolder(''); setQuery('') }}>초기화</button>}
      {!!found.length && <button type="button" onClick={() => setExpanded(new Set(open ? [] : found.map(f => f.key)))}>{open ? '모두 접기' : '모두 펼치기'}</button>}
    </div>
    {!found.length && <p>조건에 맞는 자료가 없습니다. 폴더나 검색어를 바꿔 보세요.</p>}
    {matches.map(g => <section key={g.folder} className="pl-pdf-group">
      <h3>{g.folder}<small>{g.files.length}개</small></h3>
      {g.files.map(f => {
        const shown = expanded.has(f.key)
        const id = (search ? 'pl-pdf-match-' : 'pl-pdf-') + library.findIndex(x => x.folder === g.folder) + '-' + f.no
        return <div className="pl-pdf-file" key={f.key}>
          <button type="button" className="pl-pdf-toggle" aria-expanded={shown} aria-controls={id} onClick={() => toggle(f.key)}>
            <span>{f.no}</span><strong>{f.name}</strong><small>{f.count}쪽</small><ChevronDown size={15} aria-hidden="true" />
          </button>
          <div id={id} className="pl-pdf-detail" hidden={!shown}>
            <div className="pl-pdf-labels"><span>개별본</span><span>합본</span><span>해당 쪽의 내용</span></div>
            {pdfRanges(f).map(r => <div className="pl-pdf-range" key={r.single}>
              <span>{r.single}</span><span>{r.merged}</span><p>{r.body}</p>
            </div>)}
            <nav aria-label={f.name + ' 관련 실무 주제'}>{f.links.map(link =>
              <a href={path + link} key={link}>{titles.get(link)} <ArrowRight size={12} aria-hidden="true" /></a>)}</nav>
          </div>
        </div>
      })}
    </section>)}
  </section>
}
