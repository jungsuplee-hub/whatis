// 인수인계 페이지 공통 타입 (Polarion·Teamcenter 실무 인수인계에서 함께 사용)

export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'steps'; items: { title: string; body?: string; code?: string }[] }
  | { type: 'code'; title?: string; code: string }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'note'; tone: 'warn' | 'tip'; text: string }

export type Topic = {
  id: string
  group: string
  title: string
  summary: string
  when: string
  related?: string[]
  guide: {
    title: string
    record: string
    steps: { title: string; body: string }[]
    example?: Extract<Block, { type: 'code' }>
    refs: string[]
  }
  blocks: Block[]
  source: string[]
}

// 인수인계서 (회사 제출 양식 5개 항목: 업무 범위·환경 / 상시 업무 / 비상시 업무 / 절차서·매뉴얼 / 필수 지식)
export type ReportSection = {
  no: string
  title: string
  asks: string[]
  evidence: string[]
  related?: string[]
  blocks: Block[]
}

export type HandoverReport = {
  pdfFile: string
  kicker: string
  title: string
  lead: string
  meta: [string, string][]
  sections: ReportSection[]
  blanks: string[]
}
