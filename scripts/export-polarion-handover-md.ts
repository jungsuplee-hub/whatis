// Node 22.6+ · node --experimental-strip-types scripts/export-polarion-handover-md.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import { groups, topics } from '../src/polarion-handover-data.ts'
import { polarionReport as report } from '../src/handover-report-data.ts'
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
const site = [
  '# L사 Polarion 실무 인수인계', '',
  '> [Polarion 웹 페이지](https://jungsuplee-hub.github.io/whatis/#siemens/polarion) · [인수인계서 5개 항목](polarion-handover-report.md)',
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
    if (t.related?.length) site.push('', '**관련 절차**', '', ...related(t.related))
    site.push('', '**출처**', '', ...t.source.map(s => '- ' + s))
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
writeFileSync('docs/' + file, site.join('\n') + '\n')
writeFileSync('docs/polarion-handover-report.md', form.join('\n') + '\n')
console.log(`${groups.length}개 영역, ${topics.length}개 주제, 인수인계서 ${report.sections.length}개 항목`)
