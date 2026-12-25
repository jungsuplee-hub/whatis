import { useSyncExternalStore } from 'react'
/* 진도는 이 브라우저에만 남는다 */
type State = { done: Record<string, number>; at: Record<string, number>; seen: Record<string, number>; quiz: Record<string, [number, number]>; last?: string }
const KEY = 'whatis:course'
const empty = (): State => ({ done: {}, at: {}, seen: {}, quiz: {} })
let state: State = empty()
try { state = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { /* 저장할 수 없는 브라우저 */ }
const subs = new Set<() => void>()
export function update(fn: (s: State) => Partial<State>) {
  state = { ...state, ...fn(state) }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* 저장할 수 없는 브라우저 */ }
  subs.forEach(f => f())
}
export const get = () => state
export const useCourse = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => state, () => state)
