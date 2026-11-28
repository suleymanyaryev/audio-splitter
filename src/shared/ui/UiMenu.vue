<script lang="ts">
import type { Component } from 'vue'

interface UiMenuItem {
  label: string
  // 16 px before the words, from the icon set in DESIGN.md.
  icon?: Component
  // An action that throws work away, in rust.
  danger?: boolean
  disabled?: boolean
  select: () => void
}

// A rule between two groups of items.
export type UiMenuEntry = UiMenuItem | 'separator'
</script>

<script setup lang="ts">
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'

import UiIconButton from './UiIconButton.vue'

const { size = 'sm', variant = 'secondary' } = defineProps<{
  // The button's accessible name and tooltip ("More actions").
  label: string
  items: UiMenuEntry[]
  size?: 'xs' | 'sm' | 'md'
  variant?: 'secondary' | 'ghost'
}>()

// The button's one icon.
defineSlots<{ default: () => unknown }>()

const ITEM_CLASSES = {
  plain: 'text-ink data-highlighted:bg-land/40',
  danger: 'text-split data-highlighted:bg-split data-highlighted:text-on-split',
}
</script>

<template>
  <!-- Not modal: the page keeps scrolling and the rest of it stays pressable, like a tooltip. -->
  <DropdownMenuRoot :modal="false">
    <DropdownMenuTrigger as-child>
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
      >
        <template v-for="(entry, index) in items" :key="index">
          <DropdownMenuSeparator v-if="entry === 'separator'" class="my-1 h-px bg-hairline" />
          <DropdownMenuItem
            v-else
            :disabled="entry.disabled"
            class="flex h-8 cursor-pointer items-center gap-2 rounded-control px-2 text-sm font-semibold whitespace-nowrap tint-transition outline-none data-disabled:cursor-not-allowed data-disabled:opacity-40"
            :class="ITEM_CLASSES[entry.danger ? 'danger' : 'plain']"
            @select="entry.select()"
          >
            <component :is="entry.icon" v-if="entry.icon" class="size-4 shrink-0" />
            {{ entry.label }}
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
