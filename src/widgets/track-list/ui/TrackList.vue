<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import { Trash2, X } from 'lucide-vue-next'

import { describeMeasures } from '@/entities/split/lib/confidence-band.ts'
import { matchTooltip, matchWords, type TrackMatch } from '@/entities/split/lib/match-words.ts'
import { useSplitStore, type Track } from '@/entities/split/model/split.ts'
import { releaseFocus } from '@/shared/lib/keyboard/release-focus.ts'
import { formatHundredths } from '@/shared/lib/time/format-hundredths.ts'
import { formatLengths } from '@/shared/lib/time/format-lengths.ts'
import UiCheckbox from '@/shared/ui/UiCheckbox.vue'
import UiIconButton from '@/shared/ui/UiIconButton.vue'
import UiTooltip from '@/shared/ui/UiTooltip.vue'
import TrackNameField from './TrackNameField.vue'

/*
The file as a table, one row per track in time order. A row has:
- a checkbox that keeps the track in the export (unchecked: a left-out track, by hand or as a
  duplicate, and the row is muted);
- its number, a button, so the row can be selected from the keyboard;
- its name, edited in place (`TrackNameField`), muted while the track has no name of its own, with
  a chip for each of its matches: the words ("duplicate of 01", "part of 03 from 0:30") select the
  other track, a partial match's words have a tooltip of the stretch both share, and the × dismisses
  the match;
- its start, in hundredths: for every track but the first it is a button that selects the split the
  track starts at, with a dot when Find splits was less than sure of that split (a ring for likely, a
  disc for doubtful, as on the canvases), its band and measures in a tooltip;
- its length, in whole seconds, without the hour while every track is under an hour;
- "Delete split N", which deletes the split the track starts at, joining the track onto the one
  before; the first track has none. It shows on hover, on a marked row and whenever the focus is in
  the row, so Tab still reaches it.

A click on the rest of a row selects its track; focusing a name field selects it too. A control
stops the click, so it does only what it says. The selected track's row is marked; the selected
split marks the top edge of the row whose track starts at it with a 2 px rust line and that row's
start in rust, the rust the whole-file view and the strip light. The marked row is kept in view.
The number button and the checkbox take no focus from a mouse press, so the next key goes to the
view on show. The list fills its parent's height and scrolls inside itself, the heading row staying
in view; its 4 px of padding (undone by the negative margin) keeps the focus ring of a control at
the left edge inside the scroll box.
*/
const split = useSplitStore()
const list = useTemplateRef('list')

// The words of a match are a link: it selects the other track and shows the Track view.
function selectMatched(match: TrackMatch) {
  const other = split.tracks[match.number - 1]
  if (other !== undefined) split.selectTrack(other)
}

// Whether the split the track starts at is the selected one: never for the first track.
function startsAtSelectedSplit(track: Track) {
  const selected = split.selectedSplit
  return selected !== null && track.startSplit?.id === selected.id
}

function selectStartSplit(track: Track) {
  if (track.startSplit !== null) split.selectSplit(track.startSplit.id)
}

// Joins the track onto the one before it.
function deleteStartSplit(track: Track) {
  if (track.startSplit !== null) split.deleteSplit(track.startSplit.id)
}

// The band and measures of the split a track starts at, when it gets a dot: likely or doubtful.
function dotOf(track: Track) {
  const confidence = track.startSplit?.confidence ?? null
  if (confidence === null || confidence.band === 'sure') return null
  return {
    band: confidence.band,
    label: `${confidence.band === 'likely' ? 'Likely' : 'Doubtful'} split: ${describeMeasures(confidence)}`,
  }
}

// Each track's dot by its number, worked out once when the tracks change, not on each render.
const dots = computed(() => new Map(split.tracks.map((track) => [track.number, dotOf(track)])))

const lengths = computed(() => formatLengths(split.tracks.map((track) => track.lengthSeconds)))

// After the DOM has the new mark; `nearest` leaves a row that is already visible where it is.
watch(
  () => split.selection,
  () => {
    list.value
      ?.querySelector('[aria-current="true"]')
      ?.closest('tr')
      ?.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="relative min-h-40 flex-1">
    <div ref="list" class="absolute inset-0 -mx-1 overflow-y-auto px-1">
      <table class="w-full border-separate border-spacing-0 text-left text-sm">
        <thead>
          <tr class="text-xs font-medium text-muted">
            <th scope="col" class="sticky top-0 z-10 w-6 border-b border-hairline bg-surface py-1">
              <span class="sr-only">Included</span>
            </th>
            <th scope="col" class="sticky top-0 z-10 w-8 border-b border-hairline bg-surface py-1">
              #
            </th>
            <th
              scope="col"
              class="sticky top-0 z-10 w-full border-b border-hairline bg-surface py-1 pr-3"
            >
              Name
            </th>
            <th
              scope="col"
              class="sticky top-0 z-10 w-28 border-b border-hairline bg-surface py-1 pr-3"
            >
              Start
            </th>
            <th
              scope="col"
              class="sticky top-0 z-10 w-16 border-b border-hairline bg-surface py-1 pr-2"
            >
              Length
            </th>
            <th scope="col" class="sticky top-0 z-10 w-7 border-b border-hairline bg-surface py-1">
              <span class="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(track, index) in split.tracks"
            :key="track.number"
            :aria-current="split.isTrackSelected(track) ? 'true' : undefined"
            class="group h-7 cursor-pointer scroll-mt-7 tint-transition hover:bg-land/40"
            :class="[
              split.isTrackSelected(track) ? 'bg-land/50 font-semibold' : '',
              track.isLeftOut ? 'text-muted' : '',
              /*
              The selected split: a 2 px rust line on the top edge of the row whose track starts at
              it, painted as each cell's background image, so it casts no shadow and takes no height.
              */
              startsAtSelectedSplit(track)
                ? '[&>td]:bg-[linear-gradient(var(--color-split),var(--color-split))] [&>td]:bg-[length:100%_2px] [&>td]:bg-top [&>td]:bg-no-repeat'
                : '',
            ]"
            @click="split.selectTrack(track)"
          >
            <td class="border-b border-hairline pr-2">
              <UiCheckbox
                :model-value="!track.isLeftOut"
                :label="`Include track ${track.number}`"
                class="align-middle"
                @update:model-value="split.toggleLeftOut(track.startSplit?.id ?? null)"
                @click.stop
              />
            </td>
            <td class="border-b border-hairline pr-2">
              <button
                type="button"
                :aria-label="`Select track ${track.number}, starts at ${formatHundredths(track.startSeconds)}`"
                class="inline-flex h-5 min-w-5 cursor-pointer items-center justify-center rounded-control text-muted focus-visible:focus-ring"
                @mousedown="releaseFocus"
              >
                {{ track.number }}
              </button>
            </td>
            <td class="max-w-0 border-b border-hairline pr-3">
              <!-- The name keeps room to be read; past that, the match chips cut their words short. -->
              <div class="flex items-center gap-1">
                <div class="min-w-24 flex-1">
                  <TrackNameField
                    :name="track.name"
                    :is-own="track.ownName !== null"
                    :dimmed="track.isLeftOut"
                    :label="`Name of track ${track.number}`"
                    @start="split.selectTrack(track)"
                    @save="split.renameTrack(track.startSplit?.id ?? null, $event)"
                  />
                </div>
                <ul
                  v-if="track.matches.length > 0"
                  :aria-label="`Matches of track ${track.number}`"
                  class="flex min-w-0 items-center gap-1"
                >
                  <li
                    v-for="match in track.matches"
                    :key="match.number"
                    class="inline-flex h-6 min-w-0 items-center gap-0.5 rounded-control border border-hairline pl-1.5 text-xs font-normal text-ink"
                  >
                    <UiTooltip
                      :label="matchTooltip(match, split.tracks.length)"
                      :disabled="match.kind === 'full'"
                    >
                      <button
                        type="button"
                        class="min-w-0 cursor-pointer truncate underline decoration-hairline underline-offset-2 hover:decoration-current focus-visible:focus-ring"
                        @click.stop="selectMatched(match)"
                        @mousedown="releaseFocus"
                      >
                        {{ matchWords(match, split.tracks.length) }}
                      </button>
                    </UiTooltip>
                    <UiIconButton
                      size="xs"
                      variant="ghost"
                      :label="`Dismiss the match of track ${track.number} with track ${match.number}`"
                      class="-my-px -mr-px shrink-0"
                      @click.stop="split.dismissMatch(track, match)"
                    >
                      <X class="size-3 shrink-0" />
                    </UiIconButton>
                  </li>
                </ul>
              </div>
            </td>
            <td
              class="border-b border-hairline pr-3 whitespace-nowrap"
              :class="startsAtSelectedSplit(track) ? 'text-split' : ''"
            >
              <span v-if="track.startSplit === null">{{
                formatHundredths(track.startSeconds)
              }}</span>
              <span v-else class="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  :aria-label="`Select split ${index} at ${formatHundredths(track.startSeconds)}`"
                  :aria-current="startsAtSelectedSplit(track) ? 'true' : undefined"
                  class="cursor-pointer rounded-control underline-offset-2 hover:underline focus-visible:focus-ring"
                  @click.stop="selectStartSplit(track)"
                  @mousedown="releaseFocus"
                >
                  {{ formatHundredths(track.startSeconds) }}
                </button>
                <UiTooltip
                  v-if="dots.get(track.number)"
                  :label="dots.get(track.number)?.label ?? ''"
                >
                  <span
                    role="img"
                    :aria-label="dots.get(track.number)?.label"
                    class="size-2 shrink-0 rounded-full border-[1.5px] border-split"
                    :class="dots.get(track.number)?.band === 'doubtful' ? 'bg-split' : 'bg-surface'"
                  ></span>
                </UiTooltip>
              </span>
            </td>
            <td class="border-b border-hairline pr-2 whitespace-nowrap">
              {{ lengths[index] }}
            </td>
            <td class="border-b border-hairline">
              <UiIconButton
                v-if="track.startSplit !== null"
                size="xs"
                variant="ghost"
                :label="`Delete split ${index}`"
                class="group-focus-within:opacity-100 group-hover:opacity-100"
                :class="
                  split.isTrackSelected(track) || startsAtSelectedSplit(track) ? '' : 'opacity-0'
                "
                @click.stop="deleteStartSplit(track)"
              >
                <Trash2 class="size-3.5 shrink-0" />
              </UiIconButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
