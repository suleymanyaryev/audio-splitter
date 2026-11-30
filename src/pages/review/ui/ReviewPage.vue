<script setup lang="ts">
import { computed, onUnmounted, watch } from 'vue'
import {
  BookmarkMinus,
  BookmarkPlus,
  Check,
  Download,
  FileDown,
  Merge,
  Pause,
  Play,
  Plus,
  SkipBack,
  Square,
  Trash2,
} from 'lucide-vue-next'

import { useSourceFileStore } from '@/entities/source-file/model/source-file.ts'
import { formatPendingSplits } from '@/entities/split/lib/format-edits.ts'
import { sourceStem } from '@/entities/split/lib/source-stem.ts'
import { useSplitStore, type PanelView } from '@/entities/split/model/split.ts'
import { usePageKeys } from '@/shared/lib/keyboard/use-page-keys.ts'
import UiButton from '@/shared/ui/UiButton.vue'
import UiDialog from '@/shared/ui/UiDialog.vue'
import UiIconButton from '@/shared/ui/UiIconButton.vue'
import UiPanel from '@/shared/ui/UiPanel.vue'
import UiSegmentedControl from '@/shared/ui/UiSegmentedControl.vue'
import LoudnessCurve from '@/widgets/loudness-curve/ui/LoudnessCurve.vue'
import { formatDuplicateResult } from '@/widgets/loudness-curve/lib/format-readout.ts'
import LoudnessSettings from '@/widgets/loudness-curve/ui/LoudnessSettings.vue'
import SourceWaveform from '@/widgets/source-waveform/ui/SourceWaveform.vue'
import { rangeTitle } from '@/widgets/split-zoom/lib/range-title.ts'
import { confidenceStepOfKey } from '@/widgets/split-zoom/lib/step-of-key.ts'
import { trackTitle } from '@/widgets/split-zoom/lib/track-title.ts'
import { zoomTitle } from '@/widgets/split-zoom/lib/zoom-title.ts'
import { useQuestionMarkKey } from '@/widgets/shortcuts-dialog/lib/use-question-mark-key.ts'
import { useShortcutsDialogStore } from '@/widgets/shortcuts-dialog/model/shortcuts-dialog.ts'
import ShortcutsDialog from '@/widgets/shortcuts-dialog/ui/ShortcutsDialog.vue'
import { usePlayerStore } from '@/widgets/split-zoom/model/player.ts'
import PlaySpeedControl from '@/widgets/split-zoom/ui/PlaySpeedControl.vue'
import PlayheadTime from '@/widgets/split-zoom/ui/PlayheadTime.vue'
import RangeView from '@/widgets/split-zoom/ui/RangeView.vue'
import SplitZoom from '@/widgets/split-zoom/ui/SplitZoom.vue'
import TrackView from '@/widgets/split-zoom/ui/TrackView.vue'
import VolumeControl from '@/widgets/split-zoom/ui/VolumeControl.vue'
import TrackList from '@/widgets/track-list/ui/TrackList.vue'
import TrackNamePrefixField from '@/widgets/track-list/ui/TrackNamePrefixField.vue'
import { useExportSingleStore } from '@/widgets/track-strip/model/export-single.ts'
import { useExportTracksStore } from '@/widgets/track-strip/model/export-tracks.ts'
import ExportDialog from '@/widgets/track-strip/ui/ExportDialog.vue'
import SingleExportDialog from '@/widgets/track-strip/ui/SingleExportDialog.vue'
import TrackStrip from '@/widgets/track-strip/ui/TrackStrip.vue'

/*
The review screen: each panel at its fixed canvas height, with the controls it holds. Every panel
is filled. The Whole file panel stacks the whole-file view, the track strip and the loudness controls
and curve over one time axis, the curve's. Its title row says how many tracks there are and how many
the export writes, beside "Export to folder…", which starts the export, whose overlay
(`ExportDialog`) locks the page while it runs. The zoom panel shows the zoom view, the Track view of the selected track or, once the user
has dragged out a range, the Range view, as the split store's `view` says, and its
`Split | Track | Range` control is that view, each segment disabled while it has nothing to show.
The zoom panel follows DESIGN.md's Title-Row Rule: its title row holds the view control and the
editing actions of the view on show, a button that cannot apply there is left out, and one that is
blocked stays, disabled, its tooltip saying why. The icon buttons' tooltips name them and their keys.
The Split view has "Add split" (at the window's centre) and "Delete split" (the selected split, as
Delete does on its handle; disabled with none selected). The Track view adds no split but has the
pending splits' buttons: "Add pending split" (at the mark, enabled while there is room and none is
selected), "Apply (N)" (only while there are pending splits: turns them all into splits and shows
the Split view on the first; in words, so the count shows), "Delete pending split" (only while one
is selected) and "Remove track" (track removal on the selected track, off while it is the only one).
The Range view has "Add split" at the mark.

The player bar under the view holds the playing. On the left, "Back to audition start", "Back to
track start" or "Back to range start" (the playhead to the start of what is on show, off while
nothing is), the play button, the panel's one primary ("Play across split" in the Split view, "Play"
in the others; "Stop" while a clip is decoded and "Pause" while it plays), and the playhead's time
over the length of what is on show. On the right, the play speed control (a button that shows the
speed and resets it, and a slider), the volume control (a mute button and a slider), then, past a
divider, "Export track…" or "Export range…", absent in the Split view and off while the track has
pending splits, its tooltip saying why. The line that says where a single export went is under it.

The split store holds back an action that would discard pending splits as its one open question,
and this page shows it: "Discard N pending splits?" with Apply first, Discard and Cancel, the
store's answers. Apply first comes first, so it takes the focus, and Escape cancels.

The page mounts only once the source file is ready (src/app/App.vue), which is when the split store
opens the file in its loudness curve and spectrogram, once, as one track with its gaps shown, and gets the track name prefix the file starts with:
its name without the extension and a "-", or none when nothing is left of the name. The split store
cannot import the source-file store. "New file" unmounts the page, so a new file mounts it again and
gets its own prefix.
*/
const sourceFile = useSourceFileStore()
const split = useSplitStore()
const player = usePlayerStore()
const exporter = useExportTracksStore()
const singleExport = useExportSingleStore()
const shortcuts = useShortcutsDialogStore()

// `?` anywhere on the page opens the shortcuts dialog, as the header's button does.
useQuestionMarkKey(() => {
  shortcuts.show()
})

/*
`{` and `}` anywhere on the page select the next split that still has a confidence, least sure
first, and the one before it, and open the Split view on it.
*/
usePageKeys((event) => {
  const step = confidenceStepOfKey(event)
  // Left to the browser when the walk goes nowhere, as `[` and `]` are at the end of the splits.
  return step !== null && split.selectAdjacentByConfidence(step)
})

const { loudness, loudnessWindowSeconds, durationSeconds, spectrogram } = sourceFile
const stem = sourceStem(sourceFile.file?.name ?? '')
split.setTrackNamePrefix(stem === '' ? '' : `${stem}-`)
if (loudness && loudnessWindowSeconds !== null && durationSeconds !== null) {
  split.open(
    loudness,
    { windowSeconds: loudnessWindowSeconds, durationSeconds },
    spectrogram ?? undefined,
  )
}
onUnmounted(() => {
  // First, so that no clip is left playing over a page that has no split to show.
  player.stop()
  split.reset()
  shortcuts.hide()
})

// A clip must not play over the export, which locks the page.
function exportTracks() {
  player.stop()
  void exporter.start()
}

/*
"Export track…" and "Export range…" open the name dialog, which leaves the sound alone: only
confirming the name stops it, so the file is not slowed by decoding sound. The dialog tells the
page the name, and the store then runs.
*/
function openSingleExport() {
  if (split.view === 'range') {
    if (split.range !== null) singleExport.openRange(split.range)
  } else if (split.selectedTrack !== null) {
    singleExport.openTrack(split.selectedTrack)
  }
}

function confirmSingleExport(name: string) {
  player.stop()
  void singleExport.confirm(name)
}

/*
The line that says where a single export went stays until the user's next press in the view or
a key it acts on, a view switch, a selection change or a new range. The Split view has no such line. One getter
each: a getter returning an array is a new array every time, so it would fire on any change at all.
*/
watch(
  [
    () => split.view,
    () => split.selectedTrack?.number,
    () => split.selectedSplit?.id,
    () => split.range,
  ],
  () => {
    singleExport.dismissSaved()
  },
)
// The full export and a single export never run at once; each store refuses the other's start too.
// A track with pending splits is not the track the user will get: they apply or delete them first.
const hasPendingInTrackView = computed(
  () => split.view === 'track' && split.pendingSplits.length > 0,
)
const isExporting = computed(() => exporter.isRunning || singleExport.isRunning)
// The Whole file panel's count beside Export to folder…: how many tracks there are, and how many it writes.
const trackCountLine = computed(() => {
  const count = split.tracks.length
  return `${count} ${count === 1 ? 'track' : 'tracks'} · ${split.exportTrackCount} included`
})
const savedLine = computed(() =>
  singleExport.status === 'saved' && split.view !== 'split'
    ? { file: singleExport.savedFile, folder: singleExport.savedFolderName }
    : null,
)

/*
In the Split view a new split is selected, so the arrow keys move it at once, wherever the focus is.
In the Range view it goes at the mark and nothing else changes: the user stays where they are.
*/
function addSplit() {
  if (split.view === 'range') split.addSplitAtMark()
  else split.addSplit()
}

// The Track view's buttons, with the same effect as its keys.
function addPendingSplit() {
  split.addPendingSplitAtMark()
}

function deletePendingSplit() {
  split.deleteSelectedPendingSplit()
}

// The same delete as the key, and the arrow keys go to the split selected next.
function deleteSplit() {
  const selected = split.selectedSplit
  if (selected === null) return
  split.deleteSplit(selected.id)
}

// Track removal: the splits at both ends of the selected track go, joining it to its neighbours.
function removeTrack() {
  if (split.selectedTrack !== null) split.removeTrack(split.selectedTrack)
}

/*
The duplicate search reports in the track list's title row, where its matches land: "Finding
duplicates…" while it runs, what it found after, and nothing before the first search.
*/
const duplicateLine = computed(() => {
  if (split.duplicateSearchStatus === 'running') return 'Finding duplicates…'
  const result = split.duplicateResult
  return result === null ? null : formatDuplicateResult(result.duplicates, result.partialMatches)
})

const canAddSplit = computed(() =>
  split.view === 'range' ? split.canAddSplitAtMark : split.canAddSplit,
)

/*
Why Add split is disabled, as its tooltip. A new split needs 1 s from every split and from the
file's ends: in the Split view it goes at the window's centre, in the Range view at the mark, so the
Range view's one reason also covers having no mark yet.
*/
const addSplitReason = computed(() => {
  if (canAddSplit.value) return
  return split.view === 'range'
    ? 'Click the range 1 s clear of every split and both ends of the file'
    : 'The view is centred within 1 s of a split or an end of the file'
})

/*
Why Add pending split is disabled: no mark, a pending split selected, or a mark within 1 s of the
track's ends or a pending split. A click on the track answers all three, as it deselects and marks.
*/
const addPendingSplitReason = computed(() =>
  split.canAddPendingSplit
    ? undefined
    : 'Click the track 1 s clear of its ends and every pending split',
)

// The panel's title is its largest type: the selected split's time, the selected track's name, start
// and end, or the range's start, end and length.
const title = computed(() => {
  if (split.view === 'track' && split.selectedTrack !== null)
    return trackTitle(split.selectedTrack, split.tracks.length)
  const range = split.view === 'range' ? split.range : null
  return range === null
    ? zoomTitle(split.selectedSplit?.seconds ?? null, split.splits.length)
    : rangeTitle(range)
})

/*
The split's time is the screen's one large figure; the no-split messages and the Track and Range
titles stay in the smaller headline.
*/
const showsSplitTime = computed(() => split.view === 'split' && split.selectedSplit !== null)

/*
The play button's label follows the player's status and the view: "Stop" while the clip is being
decoded, so a press can take it back, and "Pause" while it plays. The Split view's button keeps the
name of what it plays while it is idle or paused.
*/
const STRETCH_BUTTON_LABELS = { idle: 'Play', loading: 'Stop', playing: 'Pause', paused: 'Play' }
const AUDITION_BUTTON_LABELS = {
  idle: 'Play across split',
  loading: 'Stop',
  playing: 'Pause',
  paused: 'Play across split',
}
const playButtonLabel = computed(() =>
  split.view === 'split'
    ? AUDITION_BUTTON_LABELS[player.status]
    : STRETCH_BUTTON_LABELS[player.status],
)

// The dialog is open while the store holds a question; closing it any other way is a cancel.
const asking = computed({
  get: () => split.discardQuestion !== null,
  set: (open) => {
    if (!open) split.cancelDiscard()
  },
})

const view = computed<PanelView>({
  get: () => split.view,
  set: (next) => {
    split.showView(next)
  },
})
const viewOptions = computed(() => [
  { value: 'split' as const, label: 'Split' },
  { value: 'track' as const, label: 'Track', disabled: split.selectedTrack === null },
  { value: 'range' as const, label: 'Range', disabled: split.range === null },
])
</script>

<template>
  <main class="grid grid-cols-12 gap-4 px-6 py-6">
    <UiPanel title="Whole file" class="col-span-12">
      <template #actions>
        <span class="text-sm whitespace-nowrap">{{ trackCountLine }}</span>
        <UiButton
          variant="primary"
          size="lg"
          :disabled="sourceFile.status !== 'ready' || isExporting || split.exportTrackCount === 0"
          @click="exportTracks"
        >
          <Download class="size-4 shrink-0" />
          Export to folder…
        </UiButton>
      </template>
      <SourceWaveform />
      <TrackStrip class="mt-3" />
      <LoudnessSettings class="mt-4 mb-3" />
      <LoudnessCurve />
    </UiPanel>

    <UiPanel :title="title" headline :display="showsSplitTime" class="col-span-8">
      <template #actions>
        <UiSegmentedControl v-model="view" label="Panel view" :options="viewOptions" />
        <UiIconButton
          v-if="split.view !== 'track'"
          size="sm"
          label="Add split"
          :hint="split.view === 'range' ? 'Enter' : undefined"
          :reason="addSplitReason"
          :disabled="!canAddSplit"
          @click="addSplit"
        >
          <Plus class="size-4 shrink-0" />
        </UiIconButton>
        <UiIconButton
          v-if="split.view === 'split'"
          size="sm"
          label="Delete split"
          hint="Delete"
          :reason="split.selectedSplit === null ? 'Select a split first' : undefined"
          :disabled="split.selectedSplit === null"
          @click="deleteSplit"
        >
          <Trash2 class="size-4 shrink-0" />
        </UiIconButton>
        <template v-if="split.view === 'track'">
          <UiIconButton
            size="sm"
            label="Add pending split"
            hint="Enter"
            :reason="addPendingSplitReason"
            :disabled="!split.canAddPendingSplit"
            @click="addPendingSplit"
          >
            <BookmarkPlus class="size-4 shrink-0" />
          </UiIconButton>
          <UiButton
            v-if="split.pendingSplits.length > 0"
            size="sm"
            @click="split.applyPendingSplits()"
          >
            <Check class="size-4 shrink-0" />
            Apply ({{ split.pendingSplits.length }})
          </UiButton>
          <UiIconButton
            v-if="split.selectedPendingSplit !== null"
            size="sm"
            label="Delete pending split"
            hint="Delete"
            @click="deletePendingSplit"
          >
            <BookmarkMinus class="size-4 shrink-0" />
          </UiIconButton>
          <UiIconButton
            size="sm"
            label="Remove track"
            :reason="split.tracks.length < 2 ? 'The only track cannot be removed' : undefined"
            :disabled="split.tracks.length < 2"
            @click="removeTrack"
          >
            <Merge class="size-4 shrink-0" />
          </UiIconButton>
        </template>
      </template>
      <!-- Capturing, so a press the view handles itself still clears the saved line. -->
      <div @pointerdown.capture="singleExport.dismissSaved()">
        <RangeView v-if="split.view === 'range'" @acted="singleExport.dismissSaved()" />
        <TrackView v-else-if="split.view === 'track'" @acted="singleExport.dismissSaved()" />
        <SplitZoom v-else />
      </div>
      <div role="group" aria-label="Player" class="mt-3 flex items-center justify-between gap-6">
        <div class="flex items-center gap-2">
          <UiIconButton
            variant="ghost"
            size="sm"
            :label="`Back to ${split.view === 'split' ? 'audition' : split.view} start`"
            hint="Home"
            :disabled="!player.hasSubject"
            @click="player.backToStart()"
          >
            <SkipBack class="size-4 shrink-0" />
          </UiIconButton>
          <UiIconButton
            variant="primary"
            size="sm"
            :label="playButtonLabel"
            hint="Space"
            :disabled="!player.hasSubject"
            @click="player.toggle()"
          >
            <Square
              v-if="player.status === 'loading'"
              class="size-4 shrink-0"
              fill="currentColor"
              :stroke-width="0"
            />
            <Pause
              v-else-if="player.status === 'playing'"
              class="size-4 shrink-0"
              fill="currentColor"
              :stroke-width="0"
            />
            <Play v-else class="size-4 shrink-0" fill="currentColor" :stroke-width="0" />
          </UiIconButton>
          <PlayheadTime class="ml-1" />
        </div>
        <div class="flex items-center gap-2 text-muted">
          <PlaySpeedControl />
          <VolumeControl />
          <template v-if="split.view !== 'split'">
            <span aria-hidden="true" class="h-5 w-px bg-hairline" />
            <UiIconButton
              variant="ghost"
              size="sm"
              :label="split.view === 'range' ? 'Export range…' : 'Export track…'"
              :reason="hasPendingInTrackView ? 'Apply or delete pending splits first' : undefined"
              :disabled="isExporting || hasPendingInTrackView"
              @click="openSingleExport"
            >
              <FileDown class="size-4 shrink-0" />
            </UiIconButton>
          </template>
        </div>
      </div>
      <p v-if="savedLine" role="status" class="mt-2 text-sm text-muted">
        Saved <span class="font-semibold text-ink">{{ savedLine.file }}</span> in
        <span class="font-semibold text-ink">{{ savedLine.folder }}</span>
      </p>
    </UiPanel>

    <!-- As tall as the zoom panel beside it: the list fills the rest and scrolls inside itself. -->
    <UiPanel title="Track list" class="col-span-4 flex flex-col">
      <template #actions>
        <span class="text-sm whitespace-nowrap"
          >{{ split.exportTrackCount }} of {{ split.tracks.length }} included</span
        >
        <p
          v-if="split.duplicateSearchStatus === 'failed'"
          role="alert"
          class="min-w-0 text-xs font-semibold break-words text-split"
        >
          Couldn't find duplicates: {{ split.duplicateSearchFailure }}
        </p>
        <p v-else-if="duplicateLine !== null" role="status" class="text-sm whitespace-nowrap">
          {{ duplicateLine }}
        </p>
        <TrackNamePrefixField />
      </template>
      <TrackList />
    </UiPanel>

    <ExportDialog />
    <SingleExportDialog @confirm="confirmSingleExport" />
    <ShortcutsDialog />
    <UiDialog
      v-model:open="asking"
      :title="`Discard ${formatPendingSplits(split.discardQuestion?.pendingCount ?? 0)}?`"
      description="They are not splits yet. Apply them first, or discard them."
    >
      <template #actions>
        <UiButton @click="split.applyFirst()">Apply first</UiButton>
        <UiButton variant="danger" @click="split.discardPending()">Discard</UiButton>
        <UiButton @click="split.cancelDiscard()">Cancel</UiButton>
      </template>
    </UiDialog>
  </main>
</template>
