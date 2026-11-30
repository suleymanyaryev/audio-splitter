<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { formatHundredths } from '@/shared/lib/time/format-hundredths.ts'
import { usePlayheadFrames } from '../lib/use-playhead-frames.ts'
import { usePlayerStore } from '../model/player.ts'

/*
In the zoom panel's player bar, after Play: the playhead's time over the length of what is on show,
both from its start ("0:00:41.20 / 0:02:13.15"), or nothing while nothing is. While the player
plays, the playhead follows the audio, which Vue does not see, so it is copied here when the sound
starts and on each frame; otherwise it is the resting place, which Vue does see. It is a timer,
which a screen reader does not announce on every change. Albert Sans has no tabular figures, so
the box is as wide as its 23 characters in zeros, and the bar does not shift as the digits change.
*/
const player = usePlayerStore()
const heardSeconds = ref<number | null>(null)

function hear() {
  heardSeconds.value = player.playheadSeconds()
}

const isPlaying = () => player.status === 'playing'
usePlayheadFrames(isPlaying, hear)
// Sync, so the first frame of a new sound never shows where the last one was.
watch(isPlaying, hear, { flush: 'sync' })

const time = computed(() => {
  const extent = player.extent
  const playhead = isPlaying() ? heardSeconds.value : player.playheadSeconds()
  if (extent === null || playhead === null) return null
  const elapsed = Math.max(0, playhead - extent.startSeconds)
  return `${formatHundredths(elapsed)} / ${formatHundredths(extent.endSeconds - extent.startSeconds)}`
})
</script>

<template>
  <span
    v-if="time !== null"
    role="timer"
    aria-label="Playhead time"
    class="inline-block min-w-[23ch] text-sm font-semibold whitespace-nowrap text-ink"
  >
    {{ time }}
  </span>
</template>
