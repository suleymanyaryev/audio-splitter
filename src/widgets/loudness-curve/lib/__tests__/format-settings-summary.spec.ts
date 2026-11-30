import { describe, it, expect } from 'vitest'

import { formatSettingsSummary } from '../format-settings-summary.ts'

describe('formatSettingsSummary', () => {
  it('names the four settings as the sliders read them, contrast off', () => {
    expect(
      formatSettingsSummary({
        silenceThreshold: -34.72,
        minimumGapLength: 2,
        depth: 15,
        contrastOn: false,
        contrastThreshold: 5.4,
      }),
    ).toBe('−34.7 dB · 2.0 s gap · 15.0 dB deep · contrast off')
  })

  it('gives the contrast threshold while contrast is on', () => {
    expect(
      formatSettingsSummary({
        silenceThreshold: -28,
        minimumGapLength: 1.5,
        depth: 11.5,
        contrastOn: true,
        contrastThreshold: 5.4,
      }),
    ).toBe('−28.0 dB · 1.5 s gap · 11.5 dB deep · contrast 5.4 dB')
  })
})
