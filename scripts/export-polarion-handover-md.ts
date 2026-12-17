// Node 22.6+ · node --experimental-strip-types scripts/export-polarion-handover-md.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import { groups, topics } from '../src/polarion-handover-data.ts'
import { polarionReport as report } from '../src/handover-report-data.ts'
import { pdfFolders, pdfRanges } from '../src/polarion-pdf-data.ts'
import type { Block } from '../src/handover-types.ts'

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


const site = [
  '# L사 Polarion 실무 인수인계', '',
  '> [Polarion 웹 페이지](https://jungsuplee-hub.github.io/whatis/#siemens/polarion) · [전체 PDF 자료별 정리](polarion-pdf-index.md) · [인수인계서 5개 항목](polarion-handover-report.md)',
  '', '## 목차', '',
]
for (const group of groups) {
  site.push(`- **${group}**`)
  for (const t of topics.filter(t => t.group === group)) site.push(`  - [${t.title}](#${t.id})`)
}
for (const group of groups) {
  site.push('', `## ${group}`)
  for (const t of topics.filter(t => t.group === group)) {
    site.push('', `<a id="${t.id}"></a>`, '', `### ${t.title}`, '', `_${t.summary}_`, '',
      `**이럴 때 봅니다**　${t.when}`, '', blocks(t.blocks))
    if (t.id === 'onenote-map') site.push('', '[전체 PDF 요약과 개별본·합본 쪽수 보기](' + pdfFile + ')')
    if (t.related?.length) site.push('', '**관련 절차**', '', ...related(t.related))
    site.push('', '**출처**', '', ...t.source.map(s => '- ' + s))
    const refs = byTopic.get(t.id)
    if (refs) site.push('', '**PDF별 요약**', '', ...refs.map(r => '- ' + r))
  }
}

const form = [`# ${report.title}`, '', `_${report.kicker}_`, '', report.lead, '',
  '| 항목 | 내용 |', '| --- | --- |', ...report.meta.map(([k, v]) => `| ${cell(k)} | ${cell(v)} |`)]
for (const s of report.sections) {
  form.push('', `## ${s.no}. ${s.title}`, '', '> **작성 항목**　' + s.asks.join(' / '), '', blocks(s.blocks))
  if (s.related?.length) form.push('', '**관련 절차**', '', ...related(s.related, file))
}
if (report.blanks.length) form.push('', '## 확인 후 기입할 항목', '', ...report.blanks.map(b => '- [ ] ' + b))

mkdirSync('docs', { recursive: true })
writeFileSync('docs/' + pdfFile, pdf.join('\n') + '\n')
writeFileSync('docs/' + file, site.join('\n') + '\n')
writeFileSync('docs/polarion-handover-report.md', form.join('\n') + '\n')
console.log(`${groups.length}개 영역, ${topics.length}개 주제, PDF ${pdfFiles.length}개 · ${pageCount}쪽 · ${rangeCount}개 구간, 인수인계서 ${report.sections.length}개 항목`)
