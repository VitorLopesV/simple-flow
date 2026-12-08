import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import BaseButton from '@/components/common/BaseButton.vue'

describe('BaseButton', () => {
  it('usa área de clique de 24x24px no tamanho icon-sm (WCAG 2.2 AA)', () => {
    const wrapper = mount(BaseButton, { props: { size: 'icon-sm' }, slots: { default: 'x' } })
    expect(wrapper.classes()).toContain('h-6')
    expect(wrapper.classes()).toContain('w-6')
  })

  it('mantém o tamanho icon com 36x36px', () => {
    const wrapper = mount(BaseButton, { props: { size: 'icon' }, slots: { default: 'x' } })
    expect(wrapper.classes()).toContain('h-9')
    expect(wrapper.classes()).toContain('w-9')
  })
})
