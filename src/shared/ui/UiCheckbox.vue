<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'
import { Check } from 'lucide-vue-next'

import { releaseFocus } from '@/shared/lib/keyboard/release-focus.ts'

defineProps<{
  /*
  Required: the box's accessible name, for a screen reader alone. The box sits in a table row,
  whose other cells already say what it is for.
  */
  label: string
}>()

const model = defineModel<boolean>({ required: true })
</script>

<template>
  <CheckboxRoot
    v-model="model"
    :aria-label="label"
    class="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-control border border-edge bg-surface text-ink tint-transition focus-visible:focus-ring enabled:hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
    @mousedown="releaseFocus"
  >
    <CheckboxIndicator>
      <Check class="size-3 shrink-0" :stroke-width="3" />
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
