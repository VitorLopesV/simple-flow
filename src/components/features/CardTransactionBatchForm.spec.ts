import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import CardTransactionBatchForm from '@/components/features/CardTransactionBatchForm.vue'

const CATEGORIES = [
  { label: 'Despesa Fixa', value: 'fixed' },
  { label: 'Despesa Variável', value: 'variable' },
]

function mountForm(count = 3) {
  return mount(CardTransactionBatchForm, { props: { count, categories: CATEGORIES } })
}

describe('CardTransactionBatchForm', () => {
  it('informa quantas transações serão alteradas', () => {
    expect(mountForm(3).text()).toContain('3 transações selecionadas')
    expect(mountForm(1).text()).toContain('1 transação selecionada')
  })

  it('só tem Categoria e Tipo, ambos com opção de manter o valor atual', () => {
    const selects = mountForm().findAll('select')

    expect(selects).toHaveLength(2)
    expect(mountForm().text()).toContain('Manter a categoria atual')
    expect(mountForm().text()).toContain('Manter o tipo atual')
  })

  it('em branco, não permite aplicar e orienta o usuário', () => {
    const form = mountForm()

    expect(form.find('button[type="submit"]').attributes('disabled')).toBeDefined()
    expect(form.find('[role="status"]').exists()).toBe(true)
  })

  it('emite só o campo escolhido', async () => {
    const form = mountForm()

    await form.findAll('select')[1]!.setValue('LAZER')
    await form.find('form').trigger('submit')

    expect(form.emitted('save')).toEqual([[{ type: 'LAZER' }]])
  })

  it('emite categoria e tipo quando os dois são escolhidos', async () => {
    const form = mountForm()

    await form.findAll('select')[0]!.setValue('fixed')
    await form.findAll('select')[1]!.setValue('CONTA')
    await form.find('form').trigger('submit')

    expect(form.emitted('save')).toEqual([[{ categoryId: 'fixed', type: 'CONTA' }]])
  })

  it('não emite save sem nenhum campo', async () => {
    const form = mountForm()

    await form.find('form').trigger('submit')

    expect(form.emitted('save')).toBeUndefined()
  })

  it('Cancelar emite cancel', async () => {
    const form = mountForm()

    await form.findAll('button').find((b) => b.text() === 'Cancelar')!.trigger('click')

    expect(form.emitted('cancel')).toHaveLength(1)
  })
})
