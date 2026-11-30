import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { mount } from '@vue/test-utils'
import type { FoundMatch } from '@/entities/split/lib/find-matches.ts'
import { useSplitStore } from '@/entities/split/model/split.ts'
import TrackList from '../TrackList.vue'

/*
The worker is replaced by an answer the spec chooses: by default the third track repeats the first.
*/
const search = vi.hoisted(() => {
  const copyOfFirst: FoundMatch = {
    later: 2,
    earlier: 0,
    kind: 'full',
    laterShared: { from: 0, to: 34 },
    earlierShared: { from: 0, to: 34 },
  }
  return { copyOfFirst, answer: [copyOfFirst] }
})
vi.mock('@/entities/split/api/find-matches-client.ts', () => ({
  findMatchesInWorker: () => Promise.resolve(search.answer),
}))

// 100 s at 50 ms per window: loud, a 2 s silence from 20 s, loud, a 2 s silence from 70.5 s, loud.
function curveWithTwoGaps() {
  const curve = new Float32Array(2000).fill(-10)
  curve.fill(-70, 400, 440)
  curve.fill(-70, 1410, 1450)
  return curve
}

/*
Each row, in order, as number, name (its field's value), start and length; the checkbox and the
row's button are left to their own specs.
*/
function rows(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('tbody tr').map((row) => {
    const [, number, , start, length] = row.findAll('td')
    return [
      number?.text(),
      row.get<HTMLInputElement>('input').element.value,
      start?.text(),
      length?.text(),
    ]
  })
}

const trackRows = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('tbody tr')

// The include checkbox of a track, by its place in the file.
function includeBox(wrapper: ReturnType<typeof mount>, trackNumber: number) {
  const label = wrapper
    .findAll('span[id]')
    .find((span) => span.text() === `Include track ${trackNumber}`)
  return wrapper.get(`[role="checkbox"][aria-labelledby="${label?.attributes('id')}"]`)
}

// The confidence dots on the start times after the first, in order: null where there is none.
const dots = (wrapper: ReturnType<typeof mount>) =>
  trackRows(wrapper)
    .slice(1)
    .map((row) => row.find('[role="img"]'))
    .map((dot) => (dot.exists() ? dot : null))

// The words of a track's matches, one chip each.
const chipWords = (row: ReturnType<ReturnType<typeof mount>['find']> | undefined) =>
  row?.findAll('li button:not([aria-label])').map((link) => link.text())

function nameField(wrapper: ReturnType<typeof mount>, trackNumber: number) {
  return wrapper.get<HTMLInputElement>(`input[aria-label="Name of track ${trackNumber}"]`)
}

// What the three name fields show, in order.
const fieldValues = (wrapper: ReturnType<typeof mount>) =>
  [1, 2, 3].map((number) => nameField(wrapper, number).element.value)

// The dismiss button of track 3, the duplicate of these specs, with track 1.
const dismissButton = (wrapper: ReturnType<typeof mount>) =>
  wrapper.find('button[aria-label="Dismiss the match of track 3 with track 1"]')

// 107 s: three loud stretches of 35 s with a 2 s silence between each two.
function curveWithThreeLongTracks() {
  const curve = new Float32Array(2140).fill(-10)
  curve.fill(-70, 700, 740)
  curve.fill(-70, 1440, 1480)
  return curve
}

async function mountWithDuplicate() {
  const split = useSplitStore()
  split.open(curveWithThreeLongTracks(), { windowSeconds: 0.05, durationSeconds: 107 })
  split.findSplits()
  await split.findDuplicates()
  return { split, wrapper: mount(TrackList) }
}

function mountWithTwoGaps() {
  const split = useSplitStore()
  split.open(curveWithTwoGaps(), { windowSeconds: 0.05, durationSeconds: 100 })
  split.findSplits()
  return { split, wrapper: mount(TrackList) }
}

/*
100 s, median -10 dB: a 2 s silence from 20 s (a gap, sure), a 4 s dip of 12 dB from 45 s
(likely) and one of 6 dB from 70 s (doubtful).
*/
function mountWithThreeDepths() {
  const curve = new Float32Array(2000).fill(-10)
  curve.fill(-70, 400, 440)
  curve.fill(-22, 900, 980)
  curve.fill(-16, 1400, 1480)
  const split = useSplitStore()
  split.open(curve, { windowSeconds: 0.05, durationSeconds: 100 })
  split.setDepthSetting(3)
  split.findSplits()
  return { split, wrapper: mount(TrackList, { attachTo: document.body }) }
}

// Each row's `aria-current`, in order: 'true' on the marked one.
const marked = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('tbody tr').map((row) => row.attributes('aria-current'))

// What the tooltip says once the button takes the keyboard.
async function tooltipOf(button: { trigger: (event: string) => Promise<void> }) {
  await button.trigger('focus')
  const text = document.querySelector('[role="tooltip"]')?.textContent
  await button.trigger('blur')
  return text
}

describe('TrackList', () => {
  const scrollIntoView = vi.fn()

  beforeEach(() => {
    setActivePinia(createPinia())
    // jsdom has no layout and no scrollIntoView.
    Element.prototype.scrollIntoView = scrollIntoView
  })

  afterEach(() => {
    scrollIntoView.mockClear()
  })

  it('lists each track on one row, in time order', () => {
    useSplitStore().open(curveWithTwoGaps(), { windowSeconds: 0.05, durationSeconds: 100 })
    useSplitStore().findSplits()

    const wrapper = mount(TrackList)

    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual([
      'Included',
      '#',
      'Name',
      'Start',
      'Length',
      'Actions',
    ])
    expect(rows(wrapper)).toEqual([
      ['1', '01', '0:00:00.00', '0:21'],
      ['2', '02', '0:00:21.00', '0:50'],
      ['3', '03', '0:01:11.50', '0:28'],
    ])
  })

  it('shows one track over the whole file when there are no splits', () => {
    useSplitStore().open(new Float32Array(400).fill(-10), {
      windowSeconds: 0.05,
      durationSeconds: 20,
    })

    expect(rows(mount(TrackList))).toEqual([['1', '01', '0:00:00.00', '0:20']])
  })

  it('keeps its rows when the minimum gap length changes, since that changes only the gaps', async () => {
    const split = useSplitStore()
    split.open(curveWithTwoGaps(), { windowSeconds: 0.05, durationSeconds: 100 })
    split.findSplits()
    const wrapper = mount(TrackList)
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)

    split.setMinimumGapLength(3)

    await wrapper.vm.$nextTick()

    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
  })

  describe('a duplicate', () => {
    it('says "duplicate of 01" on its row, and the kept copy and the others say nothing', async () => {
      const { wrapper } = await mountWithDuplicate()

      expect(trackRows(wrapper).map((row) => row.text().includes('duplicate of'))).toEqual([
        false,
        false,
        true,
      ])
      expect(trackRows(wrapper)[2]?.text()).toContain('duplicate of 01')
    })

    it('adds the name of the kept copy to its words', async () => {
      const { split, wrapper } = await mountWithDuplicate()

      split.renameTrack(null, 'Opening')
      await wrapper.vm.$nextTick()

      expect(trackRows(wrapper)[2]?.text()).toContain('duplicate of 01 Opening')
    })

    it('says nothing before the search', () => {
      const { wrapper } = mountWithTwoGaps()

      expect(wrapper.text()).not.toContain('duplicate of')
    })

    it('looks left out, as a track left out by hand does', async () => {
      const { wrapper } = await mountWithDuplicate()

      expect(trackRows(wrapper)[2]?.classes()).toContain('text-muted')
      expect(trackRows(wrapper)[0]?.classes()).not.toContain('text-muted')
      expect(fieldValues(wrapper)).toEqual(['01', '02', ''])
    })

    it('keeps its row selectable and its button as it is', async () => {
      const { split, wrapper } = await mountWithDuplicate()

      await trackRows(wrapper)[2]?.trigger('click')

      expect(split.selectedTrack?.number).toBe(3)
      expect(wrapper.find('button[aria-label="Delete split 2"]').exists()).toBe(true)
    })
  })

  describe('a partial match', () => {
    // The third track holds the first from 3 s on, and is the stretch of the second from 12.4 s.
    beforeEach(() => {
      search.answer = [
        {
          later: 2,
          earlier: 0,
          kind: 'holds',
          laterShared: { from: 3, to: 33 },
          earlierShared: { from: 0, to: 30 },
        },
        {
          later: 2,
          earlier: 1,
          kind: 'part-of',
          laterShared: { from: 3, to: 34 },
          earlierShared: { from: 12.4, to: 43.4 },
        },
      ]
    })

    afterEach(() => {
      search.answer = [search.copyOfFirst]
    })

    it('shows a chip for each match beside the name, and leaves the track in the export', async () => {
      const { split, wrapper } = await mountWithDuplicate()

      expect(chipWords(trackRows(wrapper)[2])).toEqual(['01 from 0:03', 'part of 02 from 0:12.4'])
      expect(split.tracks[2]).toMatchObject({ inclusion: 'included', isLeftOut: false })
      expect(trackRows(wrapper)[2]?.classes()).not.toContain('text-muted')
      expect(trackRows(wrapper).map((row) => row.findAll('li').length)).toEqual([0, 0, 2])
    })

    it('gives the stretch both tracks share in a tooltip on the words', async () => {
      vi.useFakeTimers()
      const split = useSplitStore()
      split.open(curveWithThreeLongTracks(), { windowSeconds: 0.05, durationSeconds: 107 })
      split.findSplits()
      await split.findDuplicates()
      const wrapper = mount(TrackList, { attachTo: document.body })

      await wrapper.findAll('tbody tr li button')[0]?.trigger('pointermove')
      await vi.advanceTimersByTimeAsync(1000)

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        'Shared: 0:03 to 0:33 here, 0:00 to 0:30 in track 01',
      )
      wrapper.unmount()
      vi.useRealTimers()
    })

    it('has a dismiss button for each, which takes that match away alone and is one edit', async () => {
      const { split, wrapper } = await mountWithDuplicate()

      await wrapper
        .get('button[aria-label="Dismiss the match of track 3 with track 1"]')
        .trigger('click')

      expect(chipWords(trackRows(wrapper)[2])).toEqual(['part of 02 from 0:12.4'])
      expect(wrapper.findAll('button[aria-label^="Dismiss"]')).toHaveLength(1)
      expect(split.tracks[2]?.inclusion).toBe('included')
      expect(split.editCount).toBe(1)
    })
  })

  describe('the link of a match', () => {
    it('is the words, and selects the other track in the Track view', async () => {
      const { split, wrapper } = await mountWithDuplicate()
      split.selectSplit(split.splits[0]!.id)
      expect(split.view).toBe('split')

      const link = trackRows(wrapper)[2]?.get('li button:not([aria-label])')
      expect(link?.text()).toBe('duplicate of 01')
      await link?.trigger('click')

      expect(split.selectedTrack?.number).toBe(1)
      expect(split.view).toBe('track')
    })

    it('stops the row’s click, so the row does not select its own track after', async () => {
      const { split, wrapper } = await mountWithDuplicate()

      await trackRows(wrapper)[2]?.get('li button:not([aria-label])').trigger('click')

      expect(split.selectedTrack?.number).toBe(1)
    })

    it('goes to the track of its own match, one for each of several', async () => {
      search.answer = [
        {
          later: 2,
          earlier: 0,
          kind: 'holds',
          laterShared: { from: 3, to: 33 },
          earlierShared: { from: 0, to: 30 },
        },
        {
          later: 2,
          earlier: 1,
          kind: 'part-of',
          laterShared: { from: 3, to: 34 },
          earlierShared: { from: 12.4, to: 43.4 },
        },
      ]
      const { split, wrapper } = await mountWithDuplicate()
      const links = trackRows(wrapper)[2]?.findAll('li button:not([aria-label])')

      await links?.[1]?.trigger('click')

      expect(links?.map((link) => link.text())).toEqual(['01 from 0:03', 'part of 02 from 0:12.4'])
      expect(split.selectedTrack?.number).toBe(2)
      search.answer = [search.copyOfFirst]
    })

    it('asks before it discards the pending splits of the track it leaves', async () => {
      const { split, wrapper } = await mountWithDuplicate()
      split.selectTrack(split.tracks[2]!)
      split.addPendingSplit(80, false)

      await trackRows(wrapper)[2]?.get('li button:not([aria-label])').trigger('click')

      expect(split.selectedTrack?.number).toBe(3)
      expect(split.discardQuestion).toEqual({ pendingCount: 1 })
    })
  })

  describe('dismissing a match', () => {
    it('has a × in the chip of each match, named for the track, and no other has one', async () => {
      const { wrapper } = await mountWithDuplicate()

      expect(wrapper.findAll('button[aria-label^="Dismiss"]')).toHaveLength(1)
      const chip = trackRows(wrapper)[2]?.get('li')
      expect(chip?.text()).toBe('duplicate of 01')
      expect(chip?.find('button[aria-label^="Dismiss"]').element).toBe(
        dismissButton(wrapper).element,
      )
    })

    it('can be reached with Tab', async () => {
      const { wrapper } = await mountWithDuplicate()

      expect(dismissButton(wrapper).attributes('tabindex')).toBeUndefined()
      expect(dismissButton(wrapper).element.tagName).toBe('BUTTON')
    })

    it('exports the track again, takes the words and the button away, and is one edit', async () => {
      const { split, wrapper } = await mountWithDuplicate()
      expect(split.editCount).toBe(0)

      await dismissButton(wrapper).trigger('click')

      expect(split.tracks[2]).toMatchObject({ inclusion: 'included', matches: [] })
      expect(trackRows(wrapper)[2]?.text()).not.toContain('duplicate of')
      expect(dismissButton(wrapper).exists()).toBe(false)
      expect(trackRows(wrapper)[2]?.classes()).not.toContain('text-muted')
      expect(split.editCount).toBe(1)
    })

    it('stops the row’s click, so the selection stays', async () => {
      const { split, wrapper } = await mountWithDuplicate()
      split.selectTrack(split.tracks[0]!)

      await dismissButton(wrapper).trigger('click')

      expect(split.selectedTrack?.number).toBe(1)
    })

    it('leaves a track left out by hand out, without its words', async () => {
      const split = useSplitStore()
      split.open(curveWithThreeLongTracks(), { windowSeconds: 0.05, durationSeconds: 107 })
      split.findSplits()
      split.toggleLeftOut(split.tracks[2]?.startSplit?.id ?? null)
      await split.findDuplicates()
      const wrapper = mount(TrackList)
      expect(trackRows(wrapper)[2]?.text()).toContain('duplicate of 01')

      await dismissButton(wrapper).trigger('click')

      expect(trackRows(wrapper)[2]?.text()).not.toContain('duplicate of')
      expect(split.tracks[2]).toMatchObject({ inclusion: 'by-hand', isLeftOut: true })
      expect(trackRows(wrapper)[2]?.classes()).toContain('text-muted')
    })

    it('is what checking a duplicate does, which then leaves out and brings back as any track', async () => {
      const { split, wrapper } = await mountWithDuplicate()

      expect(includeBox(wrapper, 3).attributes('aria-checked')).toBe('false')
      await includeBox(wrapper, 3).trigger('click')

      expect(split.tracks[2]).toMatchObject({ inclusion: 'included', matches: [] })
      expect(includeBox(wrapper, 3).attributes('aria-checked')).toBe('true')

      await includeBox(wrapper, 3).trigger('click')
      expect(split.tracks[2]).toMatchObject({ inclusion: 'by-hand' })
      expect(includeBox(wrapper, 3).attributes('aria-checked')).toBe('false')
    })
  })

  describe('the include checkbox', () => {
    it('is on each row, named for the track, checked while the track is in the export', () => {
      const { wrapper } = mountWithTwoGaps()

      expect(
        [1, 2, 3].map((number) => includeBox(wrapper, number).attributes('aria-checked')),
      ).toEqual(['true', 'true', 'true'])
    })

    it('is there with one track too', () => {
      useSplitStore().open(new Float32Array(400).fill(-10), {
        windowSeconds: 0.05,
        durationSeconds: 20,
      })

      expect(includeBox(mount(TrackList), 1).attributes('aria-checked')).toBe('true')
    })

    it('leaves the track out when unchecked, and brings it back when checked', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      await includeBox(wrapper, 2).trigger('click')

      expect(split.tracks[1]?.isLeftOut).toBe(true)
      expect(includeBox(wrapper, 2).attributes('aria-checked')).toBe('false')

      await includeBox(wrapper, 2).trigger('click')

      expect(split.tracks[1]?.isLeftOut).toBe(false)
      expect(includeBox(wrapper, 2).attributes('aria-checked')).toBe('true')
    })

    it('changes no split and no name, and does only what it says, without selecting the row', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      const before = split.selection

      await includeBox(wrapper, 3).trigger('click')

      expect(split.splits).toHaveLength(2)
      expect(split.selection).toEqual(before)
    })

    it('mutes the left-out row, and shows its default name with no number', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.setTrackNamePrefix('set-')

      await includeBox(wrapper, 2).trigger('click')

      expect(trackRows(wrapper)[1]?.classes()).toContain('text-muted')
      expect(trackRows(wrapper)[0]?.classes()).not.toContain('text-muted')
      expect(fieldValues(wrapper)).toEqual(['set-01', 'set-', 'set-02'])
      // The number column keeps the place in the file.
      expect(rows(wrapper).map((row) => row[0])).toEqual(['1', '2', '3'])
    })

    it('keeps the screen reader’s labels at the track’s place in the file', async () => {
      const { wrapper } = mountWithTwoGaps()

      await includeBox(wrapper, 1).trigger('click')

      expect(wrapper.find('input[aria-label="Name of track 2"]').exists()).toBe(true)
      expect(wrapper.find('button[aria-label^="Select track 3"]').exists()).toBe(true)
    })
  })

  describe('a track’s start time', () => {
    it('is a button for every track but the first, naming the split it selects', () => {
      const { wrapper } = mountWithTwoGaps()

      expect(trackRows(wrapper)[0]?.findAll('button[aria-label^="Select split"]')).toHaveLength(0)
      expect(
        wrapper.findAll('button[aria-label^="Select split"]').map((button) => button.text()),
      ).toEqual(['0:00:21.00', '0:01:11.50'])
      expect(
        wrapper
          .findAll('button[aria-label^="Select split"]')
          .map((button) => button.attributes('aria-label')),
      ).toEqual(['Select split 1 at 0:00:21.00', 'Select split 2 at 0:01:11.50'])
    })

    it('selects the split the track starts at, with the Split view shown on it, not the track', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.selectTrack(split.tracks[0]!)

      await wrapper.get('button[aria-label="Select split 2 at 0:01:11.50"]').trigger('click')

      expect(split.selectedSplit).toBe(split.splits[1])
      expect(split.selectedTrack).toBeNull()
      expect(split.view).toBe('split')
      expect(split.zoomCentreSeconds).toBe(71.5)
    })

    it('renumbers its split when an earlier one goes', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      split.deleteSplit(split.splits[0]!.id)
      await wrapper.vm.$nextTick()

      expect(
        wrapper
          .findAll('button[aria-label^="Select split"]')
          .map((button) => button.attributes('aria-label')),
      ).toEqual(['Select split 1 at 0:01:11.50'])
    })
  })

  describe('the confidence dot', () => {
    it('is a ring for a likely split, a disc for a doubtful one, and none for a sure one', () => {
      const { wrapper } = mountWithThreeDepths()

      const [sure, likely, doubtful] = dots(wrapper)
      expect(sure).toBeNull()
      expect(likely?.classes()).toContain('bg-surface')
      expect(doubtful?.classes()).toContain('bg-split')
      wrapper.unmount()
    })

    it('names the band and its measures for a screen reader', () => {
      const { wrapper } = mountWithThreeDepths()

      expect(dots(wrapper).map((dot) => dot?.attributes('aria-label') ?? null)).toEqual([
        null,
        'Likely split: 12.0 dB under its surroundings',
        'Doubtful split: 6.0 dB under its surroundings',
      ])
      wrapper.unmount()
    })

    it('gives the band and its measures in a tooltip', async () => {
      vi.useFakeTimers()
      const { wrapper } = mountWithThreeDepths()

      await dots(wrapper)[1]?.trigger('pointermove')
      await vi.advanceTimersByTimeAsync(1000)

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        'Likely split: 12.0 dB under its surroundings',
      )
      wrapper.unmount()
      vi.useRealTimers()
    })

    it('gives both measures for a dip that contrast agrees with', async () => {
      const { split, wrapper } = mountWithThreeDepths()
      split.splits[1]!.confidence = { band: 'likely', depth: 5, contrast: 7.2 }
      await wrapper.vm.$nextTick()

      expect(dots(wrapper)[1]?.attributes('aria-label')).toBe(
        'Likely split: 5.0 dB under its surroundings and 7.2 dB of contrast',
      )
      wrapper.unmount()
    })

    it('has none on a manual split', async () => {
      const { split, wrapper } = mountWithThreeDepths()
      split.selectSplit(split.splits[1]!.id)

      split.moveSplit(split.splits[1]!.id, split.splits[1]!.seconds + 0.5)
      await wrapper.vm.$nextTick()

      expect(dots(wrapper).map((dot) => dot !== null)).toEqual([false, false, true])
      wrapper.unmount()
    })
  })

  describe('a row’s Delete split', () => {
    it('is on every track row but the first, named for the split the track starts at', () => {
      const { wrapper } = mountWithTwoGaps()

      const labels = trackRows(wrapper).map((row) =>
        row
          .findAll('button[aria-label^="Delete"]')
          .map((button) => button.attributes('aria-label')),
      )

      expect(labels).toEqual([[], ['Delete split 1'], ['Delete split 2']])
    })

    it('deletes the split the track starts at, joining the track onto the one before', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      await wrapper.get('button[aria-label="Delete split 2"]').trigger('click')

      expect(split.splits.map((point) => point.seconds)).toEqual([21])
      expect(rows(wrapper)).toEqual([
        ['1', '01', '0:00:00.00', '0:21'],
        ['2', '02', '0:00:21.00', '1:19'],
      ])
    })

    it('does not select the row it was clicked in', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.selectTrack(split.tracks[0]!)

      await wrapper.get('button[aria-label="Delete split 2"]').trigger('click')

      expect(split.selectedTrack?.number).toBe(1)
    })

    it('can be reached with Tab', () => {
      const { wrapper } = mountWithTwoGaps()

      const button = wrapper.get('button[aria-label="Delete split 1"]')
      expect(button.attributes('tabindex')).toBeUndefined()
      expect(button.attributes('disabled')).toBeUndefined()
    })

    it('shows while focus is in the row, and always on the selected track’s or split’s row', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      const shown = () =>
        [1, 2].map(
          (number) =>
            !wrapper.get(`button[aria-label="Delete split ${number}"]`).classes('opacity-0'),
        )
      split.selectTrack(split.tracks[0]!)
      await wrapper.vm.$nextTick()

      expect(shown()).toEqual([false, false])
      expect(wrapper.get('button[aria-label="Delete split 1"]').classes()).toContain(
        'group-focus-within:opacity-100',
      )

      split.selectTrack(split.tracks[1]!)
      await wrapper.vm.$nextTick()
      expect(shown()).toEqual([true, false])

      split.selectSplit(split.splits[1]!.id)
      await wrapper.vm.$nextTick()
      expect(shown()).toEqual([false, true])
    })

    it('says "Delete split N" in its tooltip', async () => {
      const { wrapper } = mountWithTwoGaps()

      expect(await tooltipOf(wrapper.get('button[aria-label="Delete split 2"]'))).toBe(
        'Delete split 2',
      )
    })
  })

  it('has no button that removes a track', () => {
    const { wrapper } = mountWithTwoGaps()

    expect(wrapper.findAll('button[aria-label^="Remove"]')).toHaveLength(0)
  })

  describe('lengths', () => {
    it('drops the hour from every length while all tracks are under an hour', () => {
      const curve = new Float32Array(72_000).fill(-10)
      curve.fill(-70, 400, 440)
      useSplitStore().open(curve, { windowSeconds: 0.05, durationSeconds: 3600 })
      useSplitStore().findSplits()

      expect(rows(mount(TrackList))).toEqual([
        ['1', '01', '0:00:00.00', '0:21'],
        ['2', '02', '0:00:21.00', '59:39'],
      ])
    })

    it('keep the hour while a track is an hour or longer, and the start times keep theirs', () => {
      const curve = new Float32Array(100_000).fill(-10)
      curve.fill(-70, 400, 440)
      useSplitStore().open(curve, { windowSeconds: 0.05, durationSeconds: 5000 })
      useSplitStore().findSplits()

      expect(rows(mount(TrackList))).toEqual([
        ['1', '01', '0:00:00.00', '0:00:21'],
        ['2', '02', '0:00:21.00', '1:22:59'],
      ])
    })
  })

  describe('renaming a track', () => {
    it('holds a name field in every row, the track 1 row included, capped at 100 characters', () => {
      const { wrapper } = mountWithTwoGaps()

      for (const number of [1, 2, 3]) {
        expect(nameField(wrapper, number).attributes('maxlength')).toBe('100')
      }
    })

    it('shows a track its own name once it has one', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      split.renameTrack(split.splits[1]?.id ?? null, 'Outro')
      await wrapper.vm.$nextTick()

      expect(nameField(wrapper, 3).element.value).toBe('Outro')
      expect(nameField(wrapper, 2).element.value).toBe('02')
    })

    it('saves the name on Enter', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      const field = nameField(wrapper, 3)

      await field.trigger('focus')
      await field.setValue('Intro')
      await field.trigger('keydown', { key: 'Enter' })

      expect(split.tracks[2]?.name).toBe('Intro')
      expect(split.editCount).toBe(1)
    })

    it('saves the name when the field loses focus', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      const field = nameField(wrapper, 2)

      await field.trigger('focus')
      await field.setValue('Sunrise')
      await field.trigger('blur')

      expect(split.tracks[1]?.name).toBe('Sunrise')
    })

    it('names the first track, which starts with the file', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      const field = nameField(wrapper, 1)

      await field.trigger('focus')
      await field.setValue('Opener')
      await field.trigger('blur')

      expect(split.tracks[0]?.name).toBe('Opener')
    })

    it('puts the old name back on Escape and saves nothing', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      const field = nameField(wrapper, 3)

      await field.trigger('focus')
      await field.setValue('Intro')
      await field.trigger('keydown', { key: 'Escape' })
      await field.trigger('blur')

      expect(field.element.value).toBe('03')
      expect(split.tracks[2]?.name).toBe('03')
      expect(split.hasEdits).toBe(false)
    })

    it('falls back to the number when the name is emptied', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.renameTrack(split.splits[1]?.id ?? null, 'Outro')
      await wrapper.vm.$nextTick()
      const field = nameField(wrapper, 3)

      await field.trigger('focus')
      await field.setValue(' '.repeat(3))
      await field.trigger('keydown', { key: 'Enter' })
      await wrapper.vm.$nextTick()

      expect(split.tracks[2]?.name).toBe('03')
      expect(field.element.value).toBe('03')
    })

    it('shows the trimmed name after saving', async () => {
      const { wrapper } = mountWithTwoGaps()
      const field = nameField(wrapper, 3)

      await field.trigger('focus')
      await field.setValue('  Intro ')
      await field.trigger('keydown', { key: 'Enter' })
      await wrapper.vm.$nextTick()

      expect(field.element.value).toBe('Intro')
    })

    it('counts no edit when the field is left as it was found', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      const field = nameField(wrapper, 3)

      await field.trigger('focus')
      await field.trigger('blur')

      expect(split.tracks[2]?.name).toBe('03')
      expect(split.hasEdits).toBe(false)
    })

    it('selects the track when its field is focused', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      await nameField(wrapper, 3).trigger('focus')

      expect(split.selectedTrack?.number).toBe(3)
    })

    it('selects the first track when its field is focused', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      await nameField(wrapper, 1).trigger('focus')

      expect(split.selectedTrack?.number).toBe(1)
    })
  })

  describe('the track name prefix', () => {
    it('shows each unnamed track as the prefix and its number, following the prefix at once', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      split.setTrackNamePrefix('dreamscape-')
      await wrapper.vm.$nextTick()
      expect(fieldValues(wrapper)).toEqual(['dreamscape-01', 'dreamscape-02', 'dreamscape-03'])

      split.setTrackNamePrefix('')
      await wrapper.vm.$nextTick()
      expect(fieldValues(wrapper)).toEqual(['01', '02', '03'])
    })

    it('leaves a renamed track’s name alone when the prefix changes', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.renameTrack(split.splits[0]!.id, 'Intro')

      split.setTrackNamePrefix('set-')
      await wrapper.vm.$nextTick()

      expect(fieldValues(wrapper)).toEqual(['set-01', 'Intro', 'set-03'])
    })

    it('mutes the names of unnamed tracks and not the names the user typed', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.renameTrack(split.splits[0]!.id, 'Intro')
      await wrapper.vm.$nextTick()

      expect(nameField(wrapper, 1).classes()).toContain('text-muted')
      expect(nameField(wrapper, 2).classes()).toContain('text-ink')
      expect(nameField(wrapper, 2).classes()).not.toContain('text-muted')
    })

    it('shows the name in full strength while it is being edited', async () => {
      const { wrapper } = mountWithTwoGaps()
      const field = nameField(wrapper, 1)

      await field.trigger('focus')

      expect(field.classes()).toContain('text-ink')
      expect(field.classes()).not.toContain('text-muted')
    })

    it('starts editing an unnamed track from its prefixed name, and saving it unchanged is no rename', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.setTrackNamePrefix('set-')
      await wrapper.vm.$nextTick()
      const field = nameField(wrapper, 2)

      await field.trigger('focus')
      expect(field.element.value).toBe('set-02')
      await field.trigger('keydown', { key: 'Enter' })

      expect(split.tracks[1]?.ownName).toBeNull()
      expect(split.hasEdits).toBe(false)
    })

    it('names the track after an edit of its prefixed name, and a later prefix change leaves it', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.setTrackNamePrefix('set-')
      await wrapper.vm.$nextTick()
      const field = nameField(wrapper, 2)

      await field.trigger('focus')
      await field.setValue('set-02 live')
      await field.trigger('keydown', { key: 'Enter' })
      split.setTrackNamePrefix('other-')
      await wrapper.vm.$nextTick()

      expect(split.tracks[1]?.ownName).toBe('set-02 live')
      expect(fieldValues(wrapper)).toEqual(['other-01', 'set-02 live', 'other-03'])
    })

    it('falls back to the prefixed name when a name is cleared', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.setTrackNamePrefix('set-')
      split.renameTrack(split.splits[1]!.id, 'Outro')
      await wrapper.vm.$nextTick()
      const field = nameField(wrapper, 3)

      await field.trigger('focus')
      await field.setValue('')
      await field.trigger('keydown', { key: 'Enter' })
      await wrapper.vm.$nextTick()

      expect(split.tracks[2]?.ownName).toBeNull()
      expect(field.element.value).toBe('set-03')
    })
  })

  describe('selecting a track', () => {
    it('selects the track when its row is clicked', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      await trackRows(wrapper)[2]?.trigger('click')

      expect(split.selectedTrack?.number).toBe(3)
      expect(split.selectedSplit).toBeNull()
    })

    it('selects the first track when its row is clicked', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      await trackRows(wrapper)[0]?.trigger('click')

      expect(split.selectedTrack?.number).toBe(1)
    })

    it('can be selected from the keyboard through a button in the number cell, the first row too', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      const button = trackRows(wrapper)[2]?.get('button[aria-label^="Select track"]')
      await button?.trigger('click')

      expect(button?.attributes('aria-label')).toBe('Select track 3, starts at 0:01:11.50')
      expect(split.selectedTrack?.number).toBe(3)

      const first = trackRows(wrapper)[0]?.get('button[aria-label^="Select track"]')
      await first?.trigger('click')

      expect(first?.attributes('aria-label')).toBe('Select track 1, starts at 0:00:00.00')
      expect(split.selectedTrack?.number).toBe(1)
    })
  })

  describe('the marked row', () => {
    it('is the row of the selected track, in the selected-row style', async () => {
      const { wrapper } = mountWithTwoGaps()

      // Detection selects track 1, so its row is the marked one.
      expect(marked(wrapper)).toEqual(['true', undefined, undefined])

      await trackRows(wrapper)[2]?.trigger('click')

      expect(marked(wrapper)).toEqual([undefined, undefined, 'true'])
      expect(trackRows(wrapper)[2]?.classes()).toEqual(
        expect.arrayContaining(['bg-land/50', 'font-semibold']),
      )
      expect(trackRows(wrapper)[0]?.classes()).not.toContain('bg-land/50')
    })

    it('marks the selected split on the start time of the row whose track starts at it, in rust', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      expect(wrapper.findAll('tbody [aria-current="true"]')).toHaveLength(1)

      split.selectSplit(split.splits[1]!.id)
      await wrapper.vm.$nextTick()

      const current = wrapper.findAll('tbody [aria-current="true"]')
      expect(current).toHaveLength(1)
      expect(current[0]?.attributes('aria-label')).toBe('Select split 2 at 0:01:11.50')
      expect(trackRows(wrapper)[2]?.findAll('td')[3]?.classes()).toContain('text-split')
      expect(trackRows(wrapper)[1]?.findAll('td')[3]?.classes()).not.toContain('text-split')
      expect(marked(wrapper)).toEqual([undefined, undefined, undefined])
    })

    it('is no row when nothing is selected', async () => {
      const { split, wrapper } = mountWithTwoGaps()

      split.moveZoomTo(50)
      await wrapper.vm.$nextTick()

      expect(wrapper.findAll('tbody [aria-current]')).toHaveLength(0)
    })

    it('is kept in view when a track is selected', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      scrollIntoView.mockClear()

      split.selectTrack(split.tracks[2]!)
      await wrapper.vm.$nextTick()

      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
      expect(scrollIntoView.mock.contexts.at(-1)).toBe(trackRows(wrapper)[2]?.element)
    })

    it('is kept in view when a split is selected, as the row whose track starts at it', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      scrollIntoView.mockClear()

      split.selectSplit(split.splits[1]!.id)
      await wrapper.vm.$nextTick()

      expect(scrollIntoView.mock.contexts.at(-1)).toBe(trackRows(wrapper)[2]?.element)
    })

    it('is kept in view when the selected track changes in place', async () => {
      const { split, wrapper } = mountWithTwoGaps()
      split.selectTrack(split.tracks[1]!)
      await wrapper.vm.$nextTick()
      scrollIntoView.mockClear()

      split.selectTrack(split.tracks[0]!)
      await wrapper.vm.$nextTick()

      expect(scrollIntoView.mock.contexts.at(-1)).toBe(trackRows(wrapper)[0]?.element)
    })
  })
})
