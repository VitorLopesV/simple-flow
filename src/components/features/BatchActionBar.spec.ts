import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import BatchActionBar from '@/components/features/BatchActionBar.vue'

function mountBar(props: { count?: number; disabled?: boolean; selectAllLabel?: string } = {}) {
  return mount(BatchActionBar, {
    props: { count: 2, ...props },
    slots: { default: '<button type="button" data-testid="extra">Ação</button>' },
  })
}

describe('BatchActionBar', () => {
  it('é uma região "Ações em lote" com contador em aria-live', () => {
    const bar = mountBar()

    expect(bar.attributes('role')).toBe('region')
    expect(bar.attributes('aria-label')).toBe('Ações em lote')
    expect(bar.get('[aria-live="polite"]').text()).toBe('2 selecionada(s)')
  })

  it('renderiza as ações da tela no slot', () => {
    expect(mountBar().find('[data-testid="extra"]').exists()).toBe(true)
  })

  it('emite selectAll e clear', async () => {
    const bar = mountBar()

    await bar.get('[data-testid="batch-select-all"]').trigger('click')
    await bar.get('[data-testid="batch-clear"]').trigger('click')

    expect(bar.emitted('selectAll')).toHaveLength(1)
    expect(bar.emitted('clear')).toHaveLength(1)
  })

  it('usa o rótulo acessível informado e desabilita os botões fixos', () => {
    const bar = mountBar({ selectAllLabel: 'Selecionar todas da fatura', disabled: true })
    const selectAll = bar.get('[data-testid="batch-select-all"]')

    expect(selectAll.attributes('aria-label')).toBe('Selecionar todas da fatura')
    expect(selectAll.attributes('disabled')).toBeDefined()
    expect(bar.get('[data-testid="batch-clear"]').attributes('disabled')).toBeDefined()
  })
})
