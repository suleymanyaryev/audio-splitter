import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { flushPromises, mount } from '@vue/test-utils'
import {
  DEFAULT_DEPTH_DB,
  DEFAULT_MINIMUM_GAP_SECONDS,
  DEFAULT_OFFSET_DB,
} from '@/entities/split/config/defaults.ts'
import type { FoundMatch } from '@/entities/split/lib/find-matches.ts'
import { useSplitStore } from '@/entities/split/model/split.ts'
import { SPECTRUM_BAND_COUNT } from '@/shared/lib/audio/spectrogram-builder.ts'
import { SETTINGS_UNFOLDED_STORAGE_KEY } from '../../config/settings-unfolded.ts'
import LoudnessSettings from '../LoudnessSettings.vue'

/*
The worker is replaced by an answer the spec chooses: which matches the search says there are, or
the reason it fails with. `isHolding` keeps the answer back, so the busy state can be looked at.
*/
const search = vi.hoisted(() => ({
  answer: [] as FoundMatch[],
  failure: null as string | null,
  isHolding: false,
  release: () => {},
}))
vi.mock('@/entities/split/api/find-matches-client.ts', () => ({
  findMatchesInWorker: () =>
    new Promise((resolve, reject) => {
      const answer = () => {
        if (search.failure === null) resolve(search.answer)
        else reject(new Error(search.failure))
      }
      if (search.isHolding) search.release = answer
      else answer()
    }),
}))

// A match of the later track with the earlier one, whatever they share.
function match(later: number, earlier: number, kind: FoundMatch['kind']): FoundMatch {
  return {
    later,
    earlier,
    kind,
    laterShared: { from: 0, to: 30 },
    earlierShared: { from: 0, to: 30 },
  }
}

// 20 s at 50 ms per window: loud, a 2 s silence from 10 s, loud again.
function curveWithOneGap() {
  const curve = new Float32Array(400).fill(-10)
  curve.fill(-70, 200, 240)
  return curve
}

// Find splits pressed, then the first track and the second named: two hand-made edits.
function mountEdited() {
  const split = useSplitStore()
  split.findSplits()
  split.renameTrack(null, 'Opener')
  split.renameTrack(split.splits[0]!.id, 'Closer')
  const wrapper = mountUnfolded({ attachTo: document.body })
  return { split, wrapper }
}

function dialog() {
  return document.querySelector('[role="alertdialog"]')
}

function dialogButton(text: string) {
  const button = [...(dialog()?.querySelectorAll('button') ?? [])].find(
    (candidate) => candidate.textContent === text,
  )
  if (!button) throw new Error(`no "${text}" button`)
  return button
}

// The settings as the last visit left them: unfolded, so the sliders are on show.
function mountUnfolded(options?: Parameters<typeof mount>[1]) {
  localStorage.setItem(SETTINGS_UNFOLDED_STORAGE_KEY, 'true')
  return mount(LoudnessSettings, options)
}

function summaryButton(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('button[aria-expanded]:not([aria-haspopup])')
}

const menuItems = () => [...document.querySelectorAll('[role="menuitem"]')]

function menuItem(name: string) {
  const found = menuItems().find((item) => item.textContent?.trim() === name)
  if (!found) throw new Error(`no ${name} item`)
  return found
}

// Opens the ⋯ menu, as Enter on its button does.
async function openMenu(wrapper: ReturnType<typeof mount>) {
  await wrapper.get('button[aria-label="More actions"]').trigger('keydown', { key: 'Enter' })
  await flushPromises()
}

async function chooseFromMenu(wrapper: ReturnType<typeof mount>, name: string) {
  await openMenu(wrapper)
  menuItem(name).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}

// An icon button has no text: its accessible name is its label. The other buttons are named by their words.
function nameOf(button: { attributes: (name: string) => string | undefined; text: () => string }) {
  return button.attributes('aria-label') ?? button.text()
}

function buttonNamed(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text() === text)
  if (!button) throw new Error(`no ${text} button`)
  return button
}

// What the tooltip around the button says once it takes the keyboard.
async function tooltipOf(button: { trigger: (event: string) => Promise<void> }) {
  await button.trigger('focus')
  const text = document.querySelector('[role="tooltip"]')?.textContent
  await button.trigger('blur')
  return text
}

// Three loud stretches of 35 s with a 2 s silence between each two: three tracks of 30 s or more.
function curveWithThreeLongTracks() {
  const curve = new Float32Array(2140).fill(-10)
  curve.fill(-70, 700, 740)
  curve.fill(-70, 1440, 1480)
  return curve
}

function findSplitsButton(wrapper: ReturnType<typeof mount>) {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text().startsWith('Find splits'))
  if (!button) throw new Error('no Find splits button')
  return button
}

/*
10 minutes of one loudness whose sound changes at 5:00: 20 of the 119 bands that count go down
and 20 up by 20 dB, a contrast of 11.6 dB there (docs/concepts/15-contrast.md).
*/
function openWithOneChange() {
  const columns = 12_000
  const bands = new Uint8Array(columns * SPECTRUM_BAND_COUNT).fill(60)
  for (let column = 0; column < columns; column++) {
    const first = column < columns / 2 ? 0 : 20
    bands.fill(111, column * SPECTRUM_BAND_COUNT + first, column * SPECTRUM_BAND_COUNT + first + 20)
  }
  const curve = new Float32Array(columns).fill(-10)
  useSplitStore().open(
    curve,
    { windowSeconds: 0.05, durationSeconds: 600 },
    { bands, bandCount: SPECTRUM_BAND_COUNT, topHz: 22_050 },
  )
}

const option = (wrapper: ReturnType<typeof mount>, name: 'Off' | 'On') => {
  const found = wrapper
    .get('[role="radiogroup"][aria-label="Contrast"]')
    .findAll('[role="radio"]')
    .find((candidate) => candidate.text() === name)
  if (!found) throw new Error(`no ${name} option`)
  return found
}

describe('LoudnessSettings', () => {
  beforeEach(() => {
    // The defaults and the unfolded state live in localStorage; no spec inherits another's.
    localStorage.clear()
    setActivePinia(createPinia())
    useSplitStore().open(curveWithOneGap(), { windowSeconds: 0.05, durationSeconds: 20 })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.replaceChildren()
  })

  describe('the summary', () => {
    it('names the settings as the sliders read them, with a real minus sign', () => {
      const wrapper = mount(LoudnessSettings)

      // The median is -10 dB, so the threshold starts the default offset under it.
      expect(summaryButton(wrapper).text()).toBe(
        `−${(10 + DEFAULT_OFFSET_DB).toFixed(1)} dB · ${DEFAULT_MINIMUM_GAP_SECONDS.toFixed(1)} s gap · ${DEFAULT_DEPTH_DB.toFixed(1)} dB deep · contrast off`,
      )
    })

    it('follows the settings live, and gives the contrast threshold while contrast is on', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()

      await wrapper.get('[aria-label="Depth"]').trigger('keydown', { key: 'ArrowRight' })
      await option(wrapper, 'On').trigger('click')

      expect(summaryButton(wrapper).text()).toBe(
        '−28.0 dB · 2.0 s gap · 15.1 dB deep · contrast 5.4 dB',
      )
      wrapper.unmount()
    })

    it('is a folded disclosure to start: no slider is on show', () => {
      const wrapper = mount(LoudnessSettings)

      const summary = summaryButton(wrapper)
      expect(summary.attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('[aria-label="Silence threshold"]').exists()).toBe(false)
      // Folded, the settings are off the page, so the button names nothing it controls.
      expect(summary.attributes('aria-controls')).toBeUndefined()
    })

    it('unfolds the settings it controls, in order, and folds them again', async () => {
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await summaryButton(wrapper).trigger('click')

      const summary = summaryButton(wrapper)
      expect(summary.attributes('aria-expanded')).toBe('true')
      const area = wrapper.get(`#${summary.attributes('aria-controls')}`)
      const named = area.findAll('[aria-label]').map((element) => element.attributes('aria-label'))
      expect(named).toEqual([
        'Silence threshold',
        'Minimum gap length',
        'Depth',
        'Contrast',
        'Contrast threshold',
      ])
      expect(area.findAll('button:not([role="radio"])').map((button) => button.text())).toEqual([
        'Restore built-in',
        'Save as default',
      ])

      await summaryButton(wrapper).trigger('click')

      expect(summaryButton(wrapper).attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('[aria-label="Silence threshold"]').exists()).toBe(false)
      wrapper.unmount()
    })

    it('remembers being unfolded for the next visit, and being folded again', async () => {
      const first = mount(LoudnessSettings)
      await summaryButton(first).trigger('click')
      first.unmount()

      // A new visit: a fresh store, which reads what the last one saved.
      setActivePinia(createPinia())
      useSplitStore().open(curveWithOneGap(), { windowSeconds: 0.05, durationSeconds: 20 })
      const second = mount(LoudnessSettings)
      expect(summaryButton(second).attributes('aria-expanded')).toBe('true')
      expect(second.find('[aria-label="Silence threshold"]').exists()).toBe(true)

      await summaryButton(second).trigger('click')
      second.unmount()

      setActivePinia(createPinia())
      useSplitStore().open(curveWithOneGap(), { windowSeconds: 0.05, durationSeconds: 20 })
      expect(summaryButton(mount(LoudnessSettings)).attributes('aria-expanded')).toBe('false')
    })

    it('stays folded when the browser blocks storage, and still unfolds for this visit', async () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked')
      })
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('blocked')
      })
      const wrapper = mount(LoudnessSettings)
      expect(summaryButton(wrapper).attributes('aria-expanded')).toBe('false')

      await summaryButton(wrapper).trigger('click')

      expect(summaryButton(wrapper).attributes('aria-expanded')).toBe('true')
      expect(wrapper.find('[aria-label="Silence threshold"]').exists()).toBe(true)
    })
  })

  it('reads out the settings of the split store, with a real minus sign', () => {
    const wrapper = mountUnfolded()

    // The median is -10 dB, so the threshold starts the default offset under it.
    expect(wrapper.text()).toContain('Silence threshold')
    expect(wrapper.text()).toContain(`−${(10 + DEFAULT_OFFSET_DB).toFixed(1)} dB`)
    expect(wrapper.text()).toContain('Minimum gap length')
    expect(wrapper.text()).toContain(`${DEFAULT_MINIMUM_GAP_SECONDS.toFixed(1)} s`)
  })

  it('moves the threshold in tenths of a dB through the store', async () => {
    const wrapper = mountUnfolded({ attachTo: document.body })
    await flushPromises()

    const thumb = wrapper.get('[aria-label="Silence threshold"]')
    await thumb.trigger('keydown', { key: 'ArrowRight' })

    const moved = -10 - DEFAULT_OFFSET_DB + 0.1
    expect(useSplitStore().silenceThreshold).toBeCloseTo(moved, 9)
    expect(wrapper.text()).toContain(`−${Math.abs(moved).toFixed(1)} dB`)
    wrapper.unmount()
  })

  it('moves the minimum gap length above the gap, which drops the gap and no split', async () => {
    const wrapper = mountUnfolded({ attachTo: document.body })
    await flushPromises()
    const split = useSplitStore()
    split.findSplits()
    expect(split.gaps).toHaveLength(1)

    // The gap is 2 s long, the default minimum: one step up (0.1 s) puts the minimum above it.
    const thumb = wrapper.get('[aria-label="Minimum gap length"]')
    await thumb.trigger('keydown', { key: 'ArrowRight' })

    expect(split.minimumGapLength).toBeCloseTo(DEFAULT_MINIMUM_GAP_SECONDS + 0.1, 9)
    expect(split.gaps).toHaveLength(0)
    expect(split.splits).toHaveLength(1)
    wrapper.unmount()
  })

  it('reads out the depth, and moves it in tenths of a dB through the store', async () => {
    const wrapper = mountUnfolded({ attachTo: document.body })
    await flushPromises()
    expect(wrapper.text()).toContain('Depth')
    expect(wrapper.text()).toContain(`${DEFAULT_DEPTH_DB.toFixed(1)} dB`)

    await wrapper.get('[aria-label="Depth"]').trigger('keydown', { key: 'ArrowRight' })

    expect(useSplitStore().depthSetting).toBeCloseTo(DEFAULT_DEPTH_DB + 0.1, 9)
    expect(wrapper.text()).toContain('15.1 dB')
    wrapper.unmount()
  })

  describe('the Loudness row', () => {
    it('holds the summary, Find splits and the ⋯ menu button, in that order', () => {
      const wrapper = mount(LoudnessSettings)

      expect(wrapper.findAll('button').map((button) => nameOf(button))).toEqual([
        summaryButton(wrapper).text(),
        'Find splits (1)',
        'More actions',
      ])
    })
  })

  describe('Find splits', () => {
    it('follows the depth live, and moves no split', async () => {
      const split = useSplitStore()
      // 4 s that are 16 dB under the music: a dip, and no gap.
      const curve = new Float32Array(880).fill(-10)
      curve.fill(-26, 400, 480)
      split.open(curve, { windowSeconds: 0.05, durationSeconds: 44 })
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      expect(findSplitsButton(wrapper).text()).toBe('Find splits (1)')

      // 15 dB to 16.1 dB, one tenth at a time: a dip of 16 dB is no longer deep enough.
      for (let step = 0; step < 11; step++) {
        await wrapper.get('[aria-label="Depth"]').trigger('keydown', { key: 'ArrowRight' })
      }

      expect(findSplitsButton(wrapper).text()).toBe('Find splits (0)')
      expect(split.splits).toEqual([])
      wrapper.unmount()
    })

    it('says how many splits a press would add', () => {
      const wrapper = mount(LoudnessSettings)

      expect(findSplitsButton(wrapper).text()).toBe('Find splits (1)')
      expect(findSplitsButton(wrapper).attributes('disabled')).toBeUndefined()
    })

    it('adds the splits, then stays in place, disabled at 0, and says why', async () => {
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await findSplitsButton(wrapper).trigger('click')

      const split = useSplitStore()
      expect(split.splits.map((point) => point.seconds)).toEqual([expect.closeTo(11, 9)])
      expect(findSplitsButton(wrapper).text()).toBe('Find splits (0)')
      expect(findSplitsButton(wrapper).attributes('disabled')).toBeDefined()
      // A disabled button takes no focus event from the test tools, so the event goes direct.
      findSplitsButton(wrapper).element.dispatchEvent(new FocusEvent('focus'))
      await flushPromises()
      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        'No new splits at these settings',
      )
      wrapper.unmount()
    })

    it('follows the sliders live', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()

      // One step above the 2 s gap: no gap is left to find.
      await wrapper
        .get('[aria-label="Minimum gap length"]')
        .trigger('keydown', { key: 'ArrowRight' })

      expect(findSplitsButton(wrapper).text()).toBe('Find splits (0)')
      wrapper.unmount()
    })
  })

  describe('the ⋯ menu', () => {
    it('holds Find duplicates and Clear all splits…', async () => {
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await openMenu(wrapper)

      expect(menuItems().map((item) => item.textContent?.trim())).toEqual([
        'Find duplicates',
        'Clear all splits…',
      ])
      wrapper.unmount()
    })
  })

  describe('Find duplicates', () => {
    beforeEach(() => {
      search.answer = []
      search.failure = null
      search.isHolding = false
      const split = useSplitStore()
      split.open(curveWithThreeLongTracks(), { windowSeconds: 0.05, durationSeconds: 107 })
      split.findSplits()
    })

    it('is disabled while fewer than two tracks are 30 s or longer', async () => {
      useSplitStore().open(curveWithOneGap(), { windowSeconds: 0.05, durationSeconds: 20 })
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await openMenu(wrapper)

      expect(menuItem('Find duplicates').getAttribute('aria-disabled')).toBe('true')
      wrapper.unmount()
    })

    it('starts the search and closes the menu', async () => {
      search.isHolding = true
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await chooseFromMenu(wrapper, 'Find duplicates')

      expect(useSplitStore().duplicateSearchStatus).toBe('running')
      expect(document.querySelector('[role="menu"]')).toBeNull()
      search.release()
      await flushPromises()
      wrapper.unmount()
    })

    it('records what the search found, and changes no split', async () => {
      search.answer = [match(2, 0, 'full')]
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })
      const split = useSplitStore()

      await chooseFromMenu(wrapper, 'Find duplicates')
      await flushPromises()

      expect(split.duplicateResult).toEqual({ duplicates: 1, partialMatches: 0 })
      expect(split.splits).toHaveLength(2)
      expect(split.editCount).toBe(0)
      wrapper.unmount()
    })
  })

  describe('Clear all splits…', () => {
    it('is disabled while there is no split', async () => {
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await openMenu(wrapper)

      expect(menuItem('Clear all splits…').getAttribute('aria-disabled')).toBe('true')
      wrapper.unmount()
    })

    it('runs at once, with no question, when there is nothing of the user’s to lose', async () => {
      const split = useSplitStore()
      split.findSplits()
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await chooseFromMenu(wrapper, 'Clear all splits…')

      expect(dialog()).toBeNull()
      expect(split.splits).toEqual([])
      wrapper.unmount()
    })

    it('asks first after an edit, counting it, and clears on "Clear splits"', async () => {
      const { split, wrapper } = mountEdited()

      await chooseFromMenu(wrapper, 'Clear all splits…')

      expect(dialog()?.textContent).toContain('Clear splits?')
      expect(dialog()?.textContent).toContain(
        'This deletes every split and name, and discards your 2 edits.',
      )
      expect(split.splits).toHaveLength(1)

      dialogButton('Clear splits').dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await flushPromises()

      expect(dialog()).toBeNull()
      expect(split.splits).toEqual([])
      expect(split.hasEdits).toBe(false)
      wrapper.unmount()
    })

    it('asks for pending splits alone, and counts them with the edits when there are both', async () => {
      const split = useSplitStore()
      split.findSplits()
      split.addPendingSplit(4, false)
      split.addPendingSplit(7, false)
      const wrapper = mount(LoudnessSettings, { attachTo: document.body })

      await chooseFromMenu(wrapper, 'Clear all splits…')
      expect(dialog()?.textContent).toContain('discards your 2 pending splits.')
      dialogButton('Keep splits').dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await flushPromises()

      split.renameTrack(null, 'Opener')
      await chooseFromMenu(wrapper, 'Clear all splits…')
      expect(dialog()?.textContent).toContain('discards your 1 edit and 2 pending splits.')
      wrapper.unmount()
    })

    it('puts focus on "Keep splits", which closes the question and keeps everything', async () => {
      const { split, wrapper } = mountEdited()
      await chooseFromMenu(wrapper, 'Clear all splits…')
      expect(document.activeElement).toBe(dialogButton('Keep splits'))

      dialogButton('Keep splits').dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await flushPromises()

      expect(dialog()).toBeNull()
      expect(split.splits).toHaveLength(1)
      expect(split.editCount).toBe(2)
      wrapper.unmount()
    })
  })
  describe('the default settings', () => {
    it('disables both actions while the sliders match built-in default settings', () => {
      const wrapper = mountUnfolded()

      expect(buttonNamed(wrapper, 'Save as default').attributes('disabled')).toBeDefined()
      expect(buttonNamed(wrapper, 'Restore built-in').attributes('disabled')).toBeDefined()
    })

    it('enables "Save as default" once a slider moves, and says what it would save', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()

      await wrapper.get('[aria-label="Silence threshold"]').trigger('keydown', { key: 'ArrowLeft' })

      const save = buttonNamed(wrapper, 'Save as default')
      expect(save.attributes('disabled')).toBeUndefined()
      // The median is -10 dB, so one step down is 18.1 dB under it.
      expect(await tooltipOf(save)).toBe(
        'Save 18.1 dB under the median, 2 s, 15 dB deep and contrast off at 5.4 dB as the default',
      )
      wrapper.unmount()
    })

    it('saves contrast with the others: switching it on enables the button and is in its tooltip', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      expect(buttonNamed(wrapper, 'Save as default').attributes('disabled')).toBeDefined()

      useSplitStore().setContrastOn(true)
      await flushPromises()

      const save = buttonNamed(wrapper, 'Save as default')
      expect(save.attributes('disabled')).toBeUndefined()
      expect(await tooltipOf(save)).toBe(
        'Save 18 dB under the median, 2 s, 15 dB deep and contrast on at 5.4 dB as the default',
      )
      await save.trigger('click')
      expect(buttonNamed(wrapper, 'Restore built-in').attributes('disabled')).toBeUndefined()
      wrapper.unmount()
    })

    it('saves, which disables the button and enables "Restore built-in"', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      await wrapper
        .get('[aria-label="Minimum gap length"]')
        .trigger('keydown', { key: 'ArrowLeft' })

      await buttonNamed(wrapper, 'Save as default').trigger('click')

      expect(buttonNamed(wrapper, 'Save as default').attributes('disabled')).toBeDefined()
      expect(buttonNamed(wrapper, 'Restore built-in').attributes('disabled')).toBeUndefined()
      expect(await tooltipOf(buttonNamed(wrapper, 'Restore built-in'))).toBe(
        'Put the default settings back to 18 dB under the median, 2 s, 15 dB deep and contrast off at 5.4 dB',
      )
      wrapper.unmount()
    })

    it('restores the built-in ones, and moves this file’s sliders there', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      const split = useSplitStore()
      await wrapper
        .get('[aria-label="Minimum gap length"]')
        .trigger('keydown', { key: 'ArrowLeft' })
      await buttonNamed(wrapper, 'Save as default').trigger('click')

      await buttonNamed(wrapper, 'Restore built-in').trigger('click')

      expect(split.minimumGapLength).toBe(DEFAULT_MINIMUM_GAP_SECONDS)
      expect(wrapper.text()).toContain(`${DEFAULT_MINIMUM_GAP_SECONDS.toFixed(1)} s`)
      expect(buttonNamed(wrapper, 'Restore built-in').attributes('disabled')).toBeDefined()
      wrapper.unmount()
    })
  })

  describe('with work to protect', () => {
    it('moves a setting with no question, keeping the edits, the splits and the pending splits', async () => {
      const { split, wrapper } = mountEdited()
      split.addPendingSplit(4, false)
      const before = split.silenceThreshold ?? 0

      await wrapper
        .get('[aria-label="Silence threshold"]')
        .trigger('keydown', { key: 'ArrowRight' })
      await flushPromises()

      expect(document.querySelector('[role="alertdialog"]')).toBeNull()
      expect(split.silenceThreshold).toBeCloseTo(before + 0.1, 9)
      expect(split.editCount).toBe(2)
      expect(split.pendingSplits).toEqual([4])
      expect(split.splits).toHaveLength(1)
      wrapper.unmount()
    })

    it('moves the minimum gap length the same way', async () => {
      const { split, wrapper } = mountEdited()

      await wrapper
        .get('[aria-label="Minimum gap length"]')
        .trigger('keydown', { key: 'ArrowRight' })
      await flushPromises()

      expect(document.querySelector('[role="alertdialog"]')).toBeNull()
      expect(split.minimumGapLength).toBeCloseTo(DEFAULT_MINIMUM_GAP_SECONDS + 0.1, 9)
      expect(split.tracks.map((track) => track.name)).toEqual(['Opener', 'Closer'])
      wrapper.unmount()
    })
  })

  describe('contrast', () => {
    it('has an Off | On control, off to start, beside the depth', () => {
      const wrapper = mountUnfolded()

      expect(option(wrapper, 'Off').attributes('aria-checked')).toBe('true')
      expect(option(wrapper, 'On').attributes('aria-checked')).toBe('false')
      const labels = wrapper
        .findAll('[aria-label]')
        .map((element) => element.attributes('aria-label'))
      expect(labels.indexOf('Contrast')).toBeGreaterThan(labels.indexOf('Depth'))
    })

    it('switches contrast on through the store, which changes no split', async () => {
      openWithOneChange()
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()

      await option(wrapper, 'On').trigger('click')

      const split = useSplitStore()
      expect(split.contrastOn).toBe(true)
      expect(option(wrapper, 'On').attributes('aria-checked')).toBe('true')
      expect(split.splits).toEqual([])
      wrapper.unmount()
    })

    it('puts the contrast splits in the Find splits count only while it is on', async () => {
      openWithOneChange()
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      expect(findSplitsButton(wrapper).text()).toBe('Find splits (0)')

      await option(wrapper, 'On').trigger('click')
      expect(findSplitsButton(wrapper).text()).toBe('Find splits (1)')

      await option(wrapper, 'Off').trigger('click')
      expect(findSplitsButton(wrapper).text()).toBe('Find splits (0)')
      wrapper.unmount()
    })

    it('disables the contrast threshold while contrast is off', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      const thumb = () => wrapper.get('[aria-label="Contrast threshold"]')
      expect(thumb().attributes('data-disabled')).toBeDefined()

      await option(wrapper, 'On').trigger('click')

      expect(thumb().attributes('data-disabled')).toBeUndefined()
      wrapper.unmount()
    })

    it('reads out the contrast threshold, and moves it in tenths of a dB through the store', async () => {
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      await option(wrapper, 'On').trigger('click')
      expect(wrapper.text()).toContain('Contrast threshold')
      expect(wrapper.text()).toContain('5.4 dB')

      await wrapper
        .get('[aria-label="Contrast threshold"]')
        .trigger('keydown', { key: 'ArrowRight' })

      expect(useSplitStore().contrastThreshold).toBeCloseTo(5.5, 9)
      expect(wrapper.text()).toContain('5.5 dB')
      wrapper.unmount()
    })

    it('follows the threshold live: above the peak, a press would add nothing', async () => {
      openWithOneChange()
      const wrapper = mountUnfolded({ attachTo: document.body })
      await flushPromises()
      await option(wrapper, 'On').trigger('click')
      expect(findSplitsButton(wrapper).text()).toBe('Find splits (1)')

      // End takes the slider to its top, 12 dB, over the peak's 11.6 dB.
      await wrapper.get('[aria-label="Contrast threshold"]').trigger('keydown', { key: 'End' })

      expect(useSplitStore().contrastThreshold).toBe(12)
      expect(findSplitsButton(wrapper).text()).toBe('Find splits (0)')
      wrapper.unmount()
    })
  })
})
