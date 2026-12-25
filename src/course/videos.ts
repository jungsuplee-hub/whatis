import index from './videoIndex.json'
export type Clip = { t: string; len: number; at: number; L: [number, string][] }
export type VideoInfo = { title: string; sub: string; len: number; ch: { t: string; at: number }[]; clips?: Record<string, Clip> }
export type VideoFull = Omit<VideoInfo, 'ch'> & { ch: { t: string; at: number; L: [number, string][] }[] }
export const VIDEOS = index as unknown as Record<string, VideoInfo>
export const base = import.meta.env.BASE_URL + 'video/'
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const mins = (s: number) => `${Math.max(1, Math.round(s / 60))}분`
export const seekTo = (id: string, at: number) => window.dispatchEvent(new CustomEvent('whatis:seek', { detail: { id, at } }))
