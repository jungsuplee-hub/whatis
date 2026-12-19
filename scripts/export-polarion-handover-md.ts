// Node 22.6+ · node --experimental-strip-types scripts/export-polarion-handover-md.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import { groups, topics } from '../src/polarion-handover-data.ts'
import { groups as tcGroups, topics as tcTopics } from '../src/teamcenter-site-handover-data.ts'
import { teamcenterReport, polarionReport as report } from '../src/handover-report-data.ts'
import { pdfFolders, pdfRanges } from '../src/polarion-pdf-data.ts'
import type { Block, Topic, HandoverReport } from '../src/handover-types.ts'

const cell = (s: string) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, '<br>')
const fence = (code: string) => {
  const n = Math.max(3, ...(code.match(/`+/g) ?? []).map((m) => m.length + 1))
  const f = '`'.repeat(n)
  return `${f}\n${code}\n${f}`
}

function blocks(bs: Block[]): string {
  const out: string[] = []
  for (const b of bs) {
    switch (b.type) {
      case 'p': out.push(b.text); break
      case 'list': out.push(b.items.map((i) => `- ${i}`).join('\n')); break
      case 'steps':
        out.push(b.items.map((s, i) => {
          let t = `${i + 1}. **${s.title}**`
          if (s.body) t += `\n   ${s.body}`
          if (s.code) t += `\n\n${fence(s.code).replace(/^/gm, '   ')}`
          return t
        }).join('\n'))
        break
      case 'code': out.push(`${b.title ? `**${b.title}**\n\n` : ''}${fence(b.code)}`); break
      case 'table':
        out.push([
          `| ${b.head.map(cell).join(' | ')} |`,
          `| ${b.head.map(() => '---').join(' | ')} |`,
          ...b.rows.map((r) => `| ${r.map(cell).join(' | ')} |`),
        ].join('\n'))
        break
      case 'note': out.push(`> ${b.tone === 'warn' ? '⚠️ **주의**' : '💡 **팁**'} ${b.text.replace(/\n/g, '\n> ')}`); break
    }
  }
  return out.join('\n\n')
}

const file = 'polarion-site-handover.md'
const index = new Map(topics.map(t => [t.id, t]))
const related = (ids: string[] = [], prefix = '') => ids.map(id => {
  const t = index.get(id)
  if (!t) throw new Error('Missing topic: ' + id)
  return `- [${t.title}](${prefix}#${id})`
})

if (index.size !== topics.length || topics.some(t => !groups.some(g => t.group === g))) {
  throw new Error('Check topic IDs and groups')
}
const pdfFile = 'polarion-pdf-index.md'
const pdfFiles = pdfFolders.flatMap(g => g.files)
const pageCount = pdfFiles.reduce((sum, f) => sum + f.count, 0)
const rangeCount = pdfFiles.reduce((sum, f) => sum + f.notes.length, 0)
const folderId = (i: number) => 'folder-' + (i + 1)
const pdf = [
  '# Polarion 전체 PDF 자료별 정리', '',
  '> [실무 인수인계](polarion-site-handover.md) · [웹에서 검색](https://jungsuplee-hub.github.io/whatis/#siemens/polarion-handover/onenote-map)', '',
  ...[index.get('onenote-map')!.summary, blocks(index.get('onenote-map')!.blocks)], '',
  '## 자료 찾기', '',
  '개별본은 각 PDF의 첫 쪽부터, 합본은 해당 폴더의 합본 첫 쪽부터 센 쪽수입니다. 각 표 아래의 실무 주제로 이동하면 점검 순서와 판단 기준을 볼 수 있습니다. 공개용 요약에서 실제 접속 정보와 고객 식별값은 제외했습니다.', '',
  '| 폴더 | 개별 PDF | 쪽수 |', '| --- | ---: | ---: |',
  ...pdfFolders.map(({ folder, files }, i) => `| [${folder}](#${folderId(i)}) | ${files.length} | ${files.reduce((sum, f) => sum + f.count, 0)} |`),
  `| **합계** | **${pdfFiles.length}** | **${pageCount.toLocaleString('ko-KR')}** |`,
]
const byTopic = new Map<string, string[]>()
for (const [i, { folder, files }] of pdfFolders.entries()) {
  let offset = 0
  const seen = new Set<string>()
  pdf.push('', `<a id="${folderId(i)}"></a>`, '', '## ' + folder, '')
  for (const f of files) {
    pdf.push(`- [${f.no} · ${f.name}](#${folderId(i)}-${f.no})`)
  }
  for (const f of files) {
    const anchor = folderId(i) + '-' + f.no
    if (seen.has(f.no) || f.offset !== offset || f.count < 1 || !f.links.length || f.notes[0]?.[0] !== 1 ||
        f.notes.some(([n, s], j) => !s.trim() || !Number.isInteger(n) || n > f.count || (j > 0 && n <= f.notes[j - 1][0]))) {
      throw new Error('Invalid PDF coverage: ' + anchor)
    }
    seen.add(f.no)
    offset += f.count
    for (const id of f.links) {
      const refs = byTopic.get(id) ?? []
      refs.push(`[${folder} › ${f.no} ${f.name}](${pdfFile}#${anchor})`)
      byTopic.set(id, refs)
    }
    pdf.push('', `<a id="${anchor}"></a>`, '', `### ${f.no} · ${f.name} (${f.count}쪽)`, '',
      '| 개별본 | 합본 | 해당 쪽의 내용 |', '| --- | --- | --- |',
      ...pdfRanges(f).map(r => `| ${r.single} | ${r.merged} | ${cell(r.body)} |`),
      '', '**관련 실무 주제**', '', ...related(f.links, file))
  }
  pdf.push('', '[폴더 목록으로 돌아가기](#자료-찾기)')
}

type Handbook = {
  product: 'teamcenter' | 'polarion'
  groups: readonly string[]
  topics: Topic[]
  report: HandoverReport
}

function exportHandbook({ product, groups, topics, report }: Handbook) {
  const handbookFile = product + '-site-handover.md'
  const formFile = product + '-handover-report.md'
  const isPl = product === 'polarion'
  const name = isPl ? 'Polarion' : 'Teamcenter'
  const web = 'https://jungsuplee-hub.github.io/whatis/#siemens/' + product
  const local = new Map(topics.map(t => [t.id, t]))
  const links = (ids: string[], prefix = '') => ids.map(id => {
    const target = local.get(id)
    if (!target) throw new Error('Missing ' + product + ' topic ' + id)
    return `- [${target.title}](${prefix}#${id})`
  })
  if (local.size !== topics.length || topics.some(t => !groups.includes(t.group) || !t.guide.refs.length || !t.guide.steps.length)) {
    throw new Error('Incomplete guide: ' + product)
  }
  const site = [
    `# L사 ${name} 실무 인수인계`, '',
    `> [${name} 웹 페이지](${web}) · [업무별 상세 절차](${web}-handover/procedures) · [인수인계서 5개 항목](${formFile})` +
      (isPl ? ' · [전체 PDF 자료별 정리](polarion-pdf-index.md)' : ''), '',
    '원문 기록은 Google Drive의 OneNote 변환 PDF에서 확인한 사례입니다. 점검 순서와 조회 예시는 해당 기록을 바탕으로 작성했습니다. 합본은 PDF 뷰어 기준이고 세 자리 번호는 개별 파일의 번호입니다.',
    '', '## 목차', '',
  ]
  for (const group of groups) {
    site.push(`- **${group}**`)
    for (const t of topics.filter(t => t.group === group)) site.push(`  - [${t.title}](#${t.id})`)
  }
  for (const group of groups) {
    site.push('', `## ${group}`)
    for (const t of topics.filter(t => t.group === group)) {
      const g = t.guide
      site.push('', `<a id="${t.id}"></a>`, '', `### ${t.title}`, '', `_${t.summary}_`, '',
        `**이럴 때 봅니다**　${t.when}`, '', blocks(t.blocks), '',
        '#### ' + g.title, '', '**원문 기록**　' + g.record, '', '**점검 순서**', '', blocks([{type: 'steps', items: g.steps}]))
      if (g.example) site.push('', '조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.', '', blocks([g.example]))
      site.push('', '**OneNote 변환 PDF**', '', ...g.refs.map(r => '- ' + r))
      if (isPl && t.id === 'onenote-map') site.push('', '[전체 PDF 요약과 개별본·합본 쪽수 보기](' + pdfFile + ')')
      if (t.related?.length) site.push('', '**관련 절차**', '', ...links(t.related))
      site.push('', '**출처**', '', ...t.source.map(s => '- ' + s))
      const refs = isPl && byTopic.get(t.id)
      if (refs) site.push('', '**PDF별 요약**', '', ...refs.map(r => '- ' + r))
    }
  }
  const form = [`# ${report.title}`, '', `> [실무 본문](${handbookFile}) · [웹 인수인계서](${web}-handover/report) · [인쇄용 PDF](${report.pdfFile})`, '',
    report.lead, '', '| 항목 | 내용 |', '| --- | --- |', ...report.meta.map(([k, v]) => `| ${cell(k)} | ${cell(v)} |`)]
  if (report.sections.length !== 5) throw new Error('Check ' + product + ' report')
  for (const s of report.sections) {
    if (!s.evidence.length || !s.related?.length) throw new Error('Missing report references ' + s.no)
    form.push('', `## ${s.no}. ${s.title}`, '', '> **작성 항목**　' + s.asks.join(' / '), '', blocks(s.blocks), '',
      '**OneNote 변환 PDF**', '', ...s.evidence.map(r => '- ' + r), '', '**관련 실무 주제**', '', ...links(s.related, handbookFile))
  }
  if (report.blanks.length) form.push('', '## 확인 후 기입할 항목', '', ...report.blanks.map(b => '- [ ] ' + b))
  writeFileSync('docs/' + handbookFile, site.join('\n') + '\n')
  writeFileSync('docs/' + formFile, form.join('\n') + '\n')
  console.log(`${name} · ${groups.length}개 영역 · ${topics.length}개 상세 절차 · 회사 제출용 ${report.sections.length}개 항목`)
}

mkdirSync('docs', { recursive: true })
writeFileSync('docs/' + pdfFile, pdf.join('\n') + '\n')
console.log(`Polarion PDF ${pdfFiles.length}개 · ${pageCount}쪽 · ${rangeCount}개 구간`)
exportHandbook({ product: 'polarion', groups, topics, report })
exportHandbook({ product: 'teamcenter', groups: tcGroups, topics: tcTopics, report: teamcenterReport })
