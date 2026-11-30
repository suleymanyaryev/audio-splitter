import { formatDuration } from './format-duration.ts'

/*
Lengths in whole seconds, written alike: `m:ss` while every one is under an hour (2:13, 59:59), so
the column stays narrow, and `formatDuration`'s `h:mm:ss` for all of them once one reaches an hour.
*/
export function formatLengths(seconds: number[]): string[] {
  if (seconds.some((length) => Math.floor(length) >= 3600))
    return seconds.map((length) => formatDuration(length))
  return seconds.map((length) => {
    const total = Math.floor(length)
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
  })
}
