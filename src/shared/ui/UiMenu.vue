<script lang="ts">
import type { Component } from 'vue'

interface UiMenuItem {
  label: string
  // 16 px before the words, from the icon set in DESIGN.md.
  icon?: Component
  // An action that throws work away, in rust.
  danger?: boolean
  disabled?: boolean
  /*
  Makes the item one of a choice (`menuitemradio`): true on the current one, which shows a check
  at the end. Left out, the item is a plain action.
  */
  checked?: boolean
  select: () => void
}

// A rule between two groups of items.
export type UiMenuEntry = UiMenuItem | 'separator'
</script>

<script setup lang="ts">
import { ref } from 'vue'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'

import { Check } from 'lucide-vue-next'

import UiIconButton from './UiIconButton.vue'

const { size = 'sm', variant = 'secondary' } = defineProps<{
  // The button's accessible name and tooltip ("More actions").
  label: string
  items: UiMenuEntry[]
  size?: 'sm' | 'md'
  // `inverse` is only for the header band; the menu itself keeps the page's colours.
  variant?: 'secondary' | 'inverse'
}>()

// The button's one icon.
defineSlots<{ default: () => unknown }>()

/*
Reka puts the focus back on the button when the menu closes. That is right for a menu opened with
a key, but a menu opened with a mouse press leaves the focus nowhere, as any other button does
(DESIGN.md, Focus), so the next key goes to the view on show.
*/
const isOpenedByPointer = ref(false)

function onCloseAutoFocus(event: Event) {
  if (isOpenedByPointer.value) event.preventDefault()
}

// Reka's own radio item needs a radio group around it; a choice here is an item with the radio role.
function choiceAttributes({ checked }: UiMenuItem) {
  return checked === undefined ? {} : { role: 'menuitemradio', 'aria-checked': checked }
}

const ITEM_CLASSES = {
  plain: 'text-ink data-highlighted:bg-land/40',
  danger: 'text-split data-highlighted:bg-split data-highlighted:text-on-split',
}
</script>

<template>
  <!-- Not modal: the page keeps scrolling and the rest of it stays pressable, like a tooltip. -->
  <DropdownMenuRoot :modal="false">
    <DropdownMenuTrigger
      as-child
      @pointerdown="isOpenedByPointer = true"
      @keydown="isOpenedByPointer = false"
    >
      <UiIconButton :label="label" :size="size" :variant="variant">
        <slot />
      </UiIconButton>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <!-- DESIGN.md: flat, the Flat Sleeve Rule: surface, an edge border, panel corners, no shadow. -->
      <DropdownMenuContent
        align="end"
        :side-offset="4"
        class="z-40 min-w-48 rounded-panel border border-edge bg-surface p-1"
        @close-auto-focus="onCloseAutoFocus"
      >
        <template v-for="(entry, index) in items" :key="index">
          <DropdownMenuSeparator v-if="entry === 'separator'" class="my-1 h-px bg-hairline" />
          <DropdownMenuItem
            v-else
            :disabled="entry.disabled"
            v-bind="choiceAttributes(entry)"
            class="flex h-8 cursor-pointer items-center gap-2 rounded-control px-2 text-sm font-semibold whitespace-nowrap tint-transition outline-none data-disabled:cursor-not-allowed data-disabled:opacity-40"
            :class="ITEM_CLASSES[entry.danger ? 'danger' : 'plain']"
            @select="entry.select()"
          >
            <component :is="entry.icon" v-if="entry.icon" class="size-4 shrink-0" />
            {{ entry.label }}
            <Check v-if="entry.checked" class="ml-auto size-4 shrink-0" />
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
