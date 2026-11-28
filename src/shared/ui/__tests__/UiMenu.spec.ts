import { afterEach, describe, it, expect, vi } from 'vitest'
import { h } from 'vue'

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import UiMenu, { type UiMenuEntry } from '../UiMenu.vue'

enableAutoUnmount(afterEach)

const Dot = () => h('svg', { 'data-icon': '' })

function mountMenu(items: UiMenuEntry[]) {
  return mount(UiMenu, {
    props: { label: 'More actions', items },
    slots: { default: () => h('svg') },
    attachTo: document.body,
  })
}

const menu = () => document.querySelector('[role="menu"]')
const menuItems = () => [...document.querySelectorAll('[role="menuitem"]')]

function findDuplicatesItem() {
  const found = menuItems().find((item) => item.textContent?.trim() === 'Find duplicates')
  if (!found) throw new Error('no Find duplicates item')
  return found
}

// A keyboard user opens the menu as a mouse user does: Enter on the button.
async function openMenu(wrapper: ReturnType<typeof mountMenu>) {
  await wrapper.get('button').trigger('keydown', { key: 'Enter' })
  await flushPromises()
}

describe('UiMenu', () => {
  it('is a button named by its label that says it opens a menu, closed to start', () => {
    const wrapper = mountMenu([{ label: 'Find duplicates', select: () => {} }])

    const button = wrapper.get('button')
    expect(button.attributes('aria-label')).toBe('More actions')
    expect(button.attributes('aria-haspopup')).toBe('menu')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(menu()).toBeNull()
  })

  it('opens a menu of its items in order, with the separators between them', async () => {
    const wrapper = mountMenu([
      { label: 'Find duplicates', select: () => {} },
      'separator',
      { label: 'Clear all splits…', danger: true, select: () => {} },
    ])

    await openMenu(wrapper)

    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
    expect(menuItems().map((item) => item.textContent?.trim())).toEqual([
      'Find duplicates',
      'Clear all splits…',
    ])
    expect(menu()?.querySelectorAll('[role="separator"]')).toHaveLength(1)
  })

  it('shows an item’s icon before its words', async () => {
    const wrapper = mountMenu([{ label: 'Find duplicates', icon: Dot, select: () => {} }])

    await openMenu(wrapper)

    expect(findDuplicatesItem().firstElementChild?.hasAttribute('data-icon')).toBe(true)
  })

  it('runs the chosen item and closes', async () => {
    const select = vi.fn()
    const wrapper = mountMenu([{ label: 'Find duplicates', select }])
    await openMenu(wrapper)

    findDuplicatesItem().dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()

    expect(select).toHaveBeenCalledOnce()
    expect(menu()).toBeNull()
  })

  it('marks a disabled item and does not run it', async () => {
    const select = vi.fn()
    const wrapper = mountMenu([{ label: 'Find duplicates', disabled: true, select }])
    await openMenu(wrapper)

    const item = findDuplicatesItem()
    expect(item.getAttribute('aria-disabled')).toBe('true')
    item.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()

    expect(select).not.toHaveBeenCalled()
  })
})
