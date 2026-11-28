<script setup lang="ts">
import { useId } from 'vue'
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'
import { Check } from 'lucide-vue-next'

import { releaseFocus } from '@/shared/lib/keyboard/release-focus.ts'

// The caller's click and class go to the box itself, not the wrapping label.
defineOptions({ inheritAttrs: false })

const { hideLabel = false } = defineProps<{
  // Required: the box's accessible name, shown beside it unless `hideLabel` keeps it for a screen
  // reader alone (a table row, whose other cells already say what the box is for).
  label: string
  hideLabel?: boolean
}>()

const model = defineModel<boolean>({ required: true })

const labelId = useId()
</script>

<template>
  <span class="inline-flex items-center gap-2">
    <CheckboxRoot
      v-bind="$attrs"
      v-model="model"
      :aria-labelledby="labelId"
      class="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-control border border-edge bg-surface text-ink tint-transition focus-visible:focus-ring enabled:hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
      @mousedown="releaseFocus"
    >
      <CheckboxIndicator>
        <Check class="size-3 shrink-0" :stroke-width="3" />
      </CheckboxIndicator>
    </CheckboxRoot>
    <span :id="labelId" :class="hideLabel ? 'sr-only' : 'text-sm text-ink'">{{ label }}</span>
  </span>
</template>
