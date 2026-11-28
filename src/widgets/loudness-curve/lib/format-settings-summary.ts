import { formatDecibels, formatSeconds } from './format-readout.ts'

interface LoudnessSettingsValues {
  silenceThreshold: number
  minimumGapLength: number
  depth: number
  contrastOn: boolean
  contrastThreshold: number
}

/*
The settings in one line, for the button that unfolds them, with the readouts the sliders show:
"−34.7 dB · 2.0 s gap · 15.0 dB deep · contrast off", or "contrast 5.4 dB" while contrast is on.
*/
export function formatSettingsSummary(settings: LoudnessSettingsValues): string {
  const contrast = settings.contrastOn
    ? `contrast ${formatDecibels(settings.contrastThreshold)}`
    : 'contrast off'
  return [
    formatDecibels(settings.silenceThreshold),
    `${formatSeconds(settings.minimumGapLength)} gap`,
    `${formatDecibels(settings.depth)} deep`,
    contrast,
  ].join(' · ')
}
