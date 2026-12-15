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
  blocks: Block[]
  source: string[]
}
