import { roundToTenth } from '@/entities/split/lib/round-to-tenth.ts'

// A real minus sign (U+2212), as in DESIGN.md, never a hyphen.
export function formatDecibels(decibels: number): string {
  const tenths = roundToTenth(decibels)
  const sign = tenths < 0 ? '−' : ''
  return `${sign}${Math.abs(tenths).toFixed(1)} dB`
}

export function formatSeconds(seconds: number): string {
  return `${seconds.toFixed(1)} s`
}

// The setting as a tooltip says it, with no trailing zero: "2 s", "2.5 s".
export function formatSettingSeconds(seconds: number): string {
  return `${Number(seconds.toFixed(1))} s`
}

// The depth as a tooltip says it, with no trailing zero: "15 dB", "11.5 dB".
export function formatSettingDecibels(decibels: number): string {
  return `${Number(decibels.toFixed(1))} dB`
}

// The contrast setting as a tooltip says it: "contrast off at 5.4 dB", "contrast on at 8 dB".
export function formatContrastSetting(isOn: boolean, thresholdDecibels: number): string {
  return `contrast ${isOn ? 'on' : 'off'} at ${formatSettingDecibels(thresholdDecibels)}`
}

// The threshold's distance from the median in words: "18 dB under the median".
export function formatOffset(offsetDecibels: number): string {
  const tenths = roundToTenth(offsetDecibels)
  return `${Math.abs(tenths)} dB ${tenths < 0 ? 'over' : 'under'} the median`
}
