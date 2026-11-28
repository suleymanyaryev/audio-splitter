import { describe, expect, it } from 'vitest'

import { formatLengths } from '../format-lengths.ts'

describe('formatLengths', () => {
  it('drops the hour field while every length is under an hour', () => {
    expect(formatLengths([133, 30, 3599])).toEqual(['2:13', '0:30', '59:59'])
  })

  it('keeps the hour field on every length once one is an hour or longer', () => {
    expect(formatLengths([133, 3600])).toEqual(['0:02:13', '1:00:00'])
  })

  it('writes whole seconds, dropping the fraction', () => {
    expect(formatLengths([133.9, 3599.99])).toEqual(['2:13', '59:59'])
  })

  it('is empty for no lengths', () => {
    expect(formatLengths([])).toEqual([])
  })
})
