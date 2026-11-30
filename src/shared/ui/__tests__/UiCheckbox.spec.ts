import { afterEach, describe, it, expect } from 'vitest'

import { enableAutoUnmount, mount } from '@vue/test-utils'
import UiCheckbox from '../UiCheckbox.vue'

enableAutoUnmount(afterEach)

describe('UiCheckbox', () => {
  it('is a checkbox named by its label, checked as its model says', () => {
    const wrapper = mount(UiCheckbox, { props: { modelValue: true, label: 'Include track 2' } })

    const box = wrapper.get('[role="checkbox"]')
    expect(box.attributes('aria-label')).toBe('Include track 2')
    expect(box.attributes('aria-checked')).toBe('true')
    expect(wrapper.text()).toBe('')
  })

  it('reads unchecked when its model is false', () => {
    const wrapper = mount(UiCheckbox, { props: { modelValue: false, label: 'Include track 2' } })

    expect(wrapper.get('[role="checkbox"]').attributes('aria-checked')).toBe('false')
  })

  it('emits the other value on a click', async () => {
    const wrapper = mount(UiCheckbox, { props: { modelValue: true, label: 'Include track 2' } })

    await wrapper.get('[role="checkbox"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('puts the caller’s class on the box itself', () => {
    const wrapper = mount(UiCheckbox, {
      props: { modelValue: true, label: 'Include track 2' },
      attrs: { class: 'align-middle' },
    })

    expect(wrapper.get('[role="checkbox"]').classes()).toContain('align-middle')
  })

  it('takes Tab focus with the focus ring', () => {
    const wrapper = mount(UiCheckbox, {
      props: { modelValue: true, label: 'Include track 2' },
      attachTo: document.body,
    })

    const box = wrapper.get<HTMLButtonElement>('[role="checkbox"]')
    box.element.focus()

    expect(document.activeElement).toBe(box.element)
    expect(box.classes()).toContain('focus-visible:focus-ring')
  })
})
