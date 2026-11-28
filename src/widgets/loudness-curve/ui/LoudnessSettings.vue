<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { ChevronDown, ChevronUp, Ellipsis, Eraser, ScanSearch } from 'lucide-vue-next'

import {
  CONTRAST_MAX_DB,
  CONTRAST_MIN_DB,
  DEFAULT_CONTRAST_DB,
  DEFAULT_DEPTH_DB,
  DEFAULT_MINIMUM_GAP_SECONDS,
  DEFAULT_OFFSET_DB,
  DEPTH_MAX_DB,
  DEPTH_MIN_DB,
  MINIMUM_GAP_MAX_SECONDS,
  MINIMUM_GAP_MIN_SECONDS,
  SETTING_STEP,
  THRESHOLD_MAX_DB,
  THRESHOLD_MIN_DB,
} from '@/entities/split/config/defaults.ts'
import { useSplitStore } from '@/entities/split/model/split.ts'
import UiButton from '@/shared/ui/UiButton.vue'
import UiMenu, { type UiMenuEntry } from '@/shared/ui/UiMenu.vue'
import UiSegmentedControl from '@/shared/ui/UiSegmentedControl.vue'
import UiSlider from '@/shared/ui/UiSlider.vue'
import UiTooltip from '@/shared/ui/UiTooltip.vue'
import {
  formatContrastSetting,
  formatDecibels,
  formatOffset,
  formatSettingDecibels,
  formatSeconds,
  formatSettingSeconds,
} from '../lib/format-readout.ts'
import { formatSettingsSummary } from '../lib/format-settings-summary.ts'
import { wereSettingsUnfolded, saveSettingsUnfolded } from '../api/saved-settings-unfolded.ts'
import ClearSplitsDialog from './ClearSplitsDialog.vue'

/*
The Loudness row and the settings it unfolds. The row holds a summary of the settings, which is the
button that unfolds them, "Find splits" and a ⋯ menu. Unfolded, the settings sit under the row, so
the curve below stays in sight while they move. Whether they are unfolded is a per-viewer convenience
kept in browser storage, not part of the file or an edit.
The threshold covers the curve's drawn range, −60 to 0 dB, in tenths; the minimum gap length runs
from a few windows to a long pause; the depth, from 3 to 30 dB, is how far under its surroundings a
dip must fall. Contrast, which starts off, adds a third detector for crossfaded files: an Off | On
control and a threshold from 3 to 12 dB, disabled while contrast is off. Moving any of them changes
only what is shown (the gaps, and a mark on the curve at each dip), so there is nothing to ask.
"Find splits" says how many splits a press would add, and stays in place, disabled, when it is none.
The menu's "Find duplicates" looks for tracks that are the same recording as an earlier one and
changes nothing of the user's; the page reports it. "Clear all splits…" starts over: it asks first
only when the user has edits or pending splits to lose.
"Save as default" keeps the settings (contrast on or off and its threshold with them) for every
later file, the silence threshold as a distance under the median, and "Restore built-in" puts the
built-in ones back; each is off when it would change nothing.
*/
const split = useSplitStore()
const asking = ref(false)
const settingsId = useId()

const isUnfolded = ref(wereSettingsUnfolded())
watch(isUnfolded, saveSettingsUnfolded)

const summary = computed(() =>
  formatSettingsSummary({
    silenceThreshold: split.silenceThreshold ?? 0,
    minimumGapLength: split.minimumGapLength,
    depth: split.depthSetting,
    contrastOn: split.contrastOn,
    contrastThreshold: split.contrastThreshold,
  }),
)

const contrastOptions = [
  { value: 'off' as const, label: 'Off' },
  { value: 'on' as const, label: 'On' },
]
const contrast = computed({
  get: () => (split.contrastOn ? 'on' : 'off'),
  set: (value) => split.setContrastOn(value === 'on'),
})

const findSplitsTooltip = computed(() => {
  if (split.proposedSplits.length === 0) return 'No new splits at these settings'
  return split.contrastOn
    ? 'Add a split at each gap, each dip and each contrast peak that has none near it'
    : 'Add a split at each gap and each dip that has none near it'
})

function clearSplits() {
  if (split.hasEdits || split.pendingSplits.length > 0) asking.value = true
  else split.clearSplits()
}

function confirmClear() {
  asking.value = false
  split.clearSplits()
}

const menuItems = computed<UiMenuEntry[]>(() => [
  {
    label: 'Find duplicates',
    icon: ScanSearch,
    disabled: !split.canFindDuplicates,
    select: () => void split.findDuplicates(),
  },
  'separator',
  {
    label: 'Clear all splits…',
    icon: Eraser,
    danger: true,
    disabled: !split.canClearSplits,
    select: clearSplits,
  },
])
</script>

<template>
  <div>
    <div class="flex items-center gap-2">
      <UiTooltip :label="isUnfolded ? 'Hide the settings' : 'Show the settings'">
        <UiButton
          size="sm"
          :aria-expanded="isUnfolded"
          :aria-controls="settingsId"
          @click="isUnfolded = !isUnfolded"
        >
          {{ summary }}
          <ChevronUp v-if="isUnfolded" class="size-4 shrink-0" />
          <ChevronDown v-else class="size-4 shrink-0" />
        </UiButton>
      </UiTooltip>
      <div class="ml-auto flex items-center gap-2">
        <UiTooltip :label="findSplitsTooltip">
          <UiButton
            size="sm"
            :disabled="split.proposedSplits.length === 0"
            @click="split.findSplits()"
          >
            Find splits ({{ split.proposedSplits.length }})
          </UiButton>
        </UiTooltip>
        <UiMenu label="More actions" :items="menuItems">
          <Ellipsis class="size-4 shrink-0" />
        </UiMenu>
      </div>
    </div>
    <div
      v-if="isUnfolded"
      :id="settingsId"
      class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hairline pt-3"
    >
      <UiSlider
        :model-value="split.silenceThreshold ?? 0"
        label="Silence threshold"
        :readout="formatDecibels(split.silenceThreshold ?? 0)"
        :min="THRESHOLD_MIN_DB"
        :max="THRESHOLD_MAX_DB"
        :step="SETTING_STEP"
        class="w-80"
        @update:model-value="split.setSilenceThreshold"
      />
      <UiSlider
        :model-value="split.minimumGapLength"
        label="Minimum gap length"
        :readout="formatSeconds(split.minimumGapLength)"
        :min="MINIMUM_GAP_MIN_SECONDS"
        :max="MINIMUM_GAP_MAX_SECONDS"
        :step="SETTING_STEP"
        class="w-80"
        @update:model-value="split.setMinimumGapLength"
      />
      <UiSlider
        :model-value="split.depthSetting"
        label="Depth"
        :readout="formatDecibels(split.depthSetting)"
        :min="DEPTH_MIN_DB"
        :max="DEPTH_MAX_DB"
        :step="SETTING_STEP"
        class="w-80"
        @update:model-value="split.setDepthSetting"
      />
      <!-- Contrast and its threshold wrap together, so the threshold stays beside its switch. -->
      <div class="flex items-center gap-x-5">
        <UiSegmentedControl v-model="contrast" label="Contrast" :options="contrastOptions" />
        <UiSlider
          :model-value="split.contrastThreshold"
          label="Contrast threshold"
          :readout="formatDecibels(split.contrastThreshold)"
          :min="CONTRAST_MIN_DB"
          :max="CONTRAST_MAX_DB"
          :step="SETTING_STEP"
          :disabled="!split.contrastOn"
          class="w-80"
          @update:model-value="split.setContrastThreshold"
        />
      </div>
      <div class="ml-auto flex items-center gap-2">
        <UiTooltip
          :label="`Put the default settings back to ${formatOffset(DEFAULT_OFFSET_DB)}, ${formatSettingSeconds(DEFAULT_MINIMUM_GAP_SECONDS)}, ${formatSettingDecibels(DEFAULT_DEPTH_DB)} deep and ${formatContrastSetting(false, DEFAULT_CONTRAST_DB)}`"
        >
          <UiButton
            size="sm"
            :disabled="split.areDefaultSettingsBuiltIn"
            @click="split.restoreBuiltIn()"
          >
            Restore built-in
          </UiButton>
        </UiTooltip>
        <UiTooltip
          :label="`Save ${formatOffset(split.currentOffsetDb ?? 0)}, ${formatSettingSeconds(split.minimumGapLength)}, ${formatSettingDecibels(split.depthSetting)} deep and ${formatContrastSetting(split.contrastOn, split.contrastThreshold)} as the default`"
        >
          <UiButton
            size="sm"
            :disabled="split.matchesDefaultSettings"
            @click="split.saveAsDefault()"
          >
            Save as default
          </UiButton>
        </UiTooltip>
      </div>
    </div>
    <ClearSplitsDialog
      v-model:open="asking"
      :edit-count="split.editCount"
      :pending-count="split.pendingSplits.length"
      @clear="confirmClear"
    />
  </div>
</template>
