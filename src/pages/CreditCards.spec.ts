import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import InvoiceSpendingChart from '@/components/features/InvoiceSpendingChart.vue'
import CreditCards from '@/pages/CreditCards.vue'
import { EditedMonthsError } from '@/services/http'
import { creditCardService } from '@/services/creditCardService'
import { useCategoryStore } from '@/stores/categoryStore'
import { useCreditCardStore } from '@/stores/creditCardStore'
import type { CardTransaction, CreditCardWithInvoice } from '@/types/creditCard'
import type { ExpenseType } from '@/types/expense'

vi.mock('@/services/creditCardService', () => ({
  creditCardService: {
    listWithInvoices: vi.fn(),
    updateTransactionsBatch: vi.fn(),
    removeTransactionsBatch: vi.fn(),
  },
}))

const listWithInvoices = vi.mocked(creditCardService.listWithInvoices)

function transaction(id: string, cardId: string, type: ExpenseType, amount: number): CardTransaction {
  return {
    id,
    cardId,
    invoiceId: `invoice-${cardId}`,
    description: `Compra ${id}`,
    amount,
    date: '2026-10-05',
    categoryId: 'variable',
    type,
    installment: 1,
    totalInstallments: 1,
    recurring: false,
    createdAt: '',
    updatedAt: '',
  }
}

function withInvoice(id: string, transactions: CardTransaction[] | null): CreditCardWithInvoice {
  return {
    card: {
      id,
      name: `Cartão ${id}`,
      brand: 'VISA',
      lastDigits: '1234',
      limit: 5000,
      closingDay: 5,
      dueDay: 12,
      color: '#000000',
      active: true,
      createdAt: '',
    },
    invoice: transactions && {
      id: `invoice-${id}`,
      cardId: id,
      referenceMonth: '2026-10',
      closingDate: '2026-10-05',
      dueDate: '2026-10-12',
      total: transactions.reduce((sum, item) => sum + item.amount, 0),
      status: 'ABERTA',
      paidAt: null,
      transactions,
    },
    limitUsage: 0,
  }
}

const CARDS = [
  withInvoice('A', [transaction('a1', 'A', 'LAZER', 80), transaction('a2', 'A', 'CONTA', 20)]),
  withInvoice('B', [transaction('b1', 'B', 'TRANSPORTE', 45)]),
  withInvoice('C', null),
]

const STUBS = { StatisticsChart: true, MonthPicker: true, teleport: true }

let wrapper: VueWrapper | undefined

async function mountComponent(cards = CARDS) {
  listWithInvoices.mockResolvedValue(cards)
  wrapper = mount(CreditCards, { global: { stubs: STUBS } })
  await flushPromises()
  return wrapper
}

const spendingChart = (screen: VueWrapper) => screen.findComponent(InvoiceSpendingChart)

beforeEach(() => {
  setActivePinia(createPinia())
  useCategoryStore().categories = [
    { id: 'variable', name: 'Despesa Variável', type: 'CONTA_VARIAVEL', movement: 'SAIDA', color: '#14b8a6' },
  ]
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.clearAllMocks()
})

describe('gráfico de gastos da fatura', () => {
  it('plota a fatura do cartão selecionado', async () => {
    const screen = await mountComponent()

    expect(spendingChart(screen).props('transactions')).toEqual(CARDS[0]?.invoice?.transactions)
    expect(spendingChart(screen).props('description')).toBe('Cartão A')
    expect(spendingChart(screen).props('loading')).toBe(false)
  })

  it('acompanha a troca de cartão', async () => {
    const screen = await mountComponent()

    useCreditCardStore().select('B')
    await flushPromises()

    expect(spendingChart(screen).props('transactions')).toEqual(CARDS[1]?.invoice?.transactions)
    expect(spendingChart(screen).props('description')).toBe('Cartão B')
  })

  it('usa a fatura inteira, sem os filtros da tabela, para a soma bater com o total', async () => {
    const screen = await mountComponent()

    useCreditCardStore().filterByType('LAZER')
    await flushPromises()

    expect(spendingChart(screen).props('transactions')).toHaveLength(2)
  })

  it('cartão sem fatura no mês: o gráfico recebe uma lista vazia (estado vazio)', async () => {
    const screen = await mountComponent()

    useCreditCardStore().select('C')
    await flushPromises()

    expect(spendingChart(screen).props('transactions')).toEqual([])
    expect(screen.text()).toContain('Sem gastos na fatura')
  })

  it('não aparece quando não há cartão cadastrado', async () => {
    const screen = await mountComponent([])

    expect(spendingChart(screen).exists()).toBe(false)
  })
})

describe('seleção múltipla na fatura', () => {
  const updateBatch = vi.mocked(creditCardService.updateTransactionsBatch)
  const removeBatch = vi.mocked(creditCardService.removeTransactionsBatch)

  const rows = (screen: VueWrapper) => screen.findAll('tbody tr')
  const button = (screen: VueWrapper, text: string) =>
    screen.findAll('button').find((item) => item.text() === text)
  const selectAll = (screen: VueWrapper) => screen.get('[data-testid="batch-select-all"]').trigger('click')

  beforeEach(() => {
    updateBatch.mockResolvedValue([])
    removeBatch.mockResolvedValue(undefined)
  })

  it('não usa checkboxes nem o botão "Selecionar todos" no cabeçalho', async () => {
    const screen = await mountComponent()

    expect(screen.find('input[type="checkbox"]').exists()).toBe(false)
    expect(button(screen, 'Selecionar todos')).toBeUndefined()
  })

  it('a linha é focável e expõe aria-selected', async () => {
    const screen = await mountComponent()

    expect(rows(screen)[0]!.attributes('tabindex')).toBe('0')
    expect(rows(screen)[0]!.attributes('aria-selected')).toBe('false')
  })

  it('clicar na linha seleciona (com destaque) e clicar de novo desmarca', async () => {
    const screen = await mountComponent()

    await rows(screen)[0]!.trigger('click')
    expect(rows(screen)[0]!.attributes('aria-selected')).toBe('true')
    expect(rows(screen)[0]!.classes()).toContain('bg-success/20')
    expect(screen.get('[role="region"]').text()).toContain('1 selecionada')

    await rows(screen)[0]!.trigger('click')
    expect(screen.find('[role="region"]').exists()).toBe(false)
  })

  it('Enter e Espaço na linha alternam a seleção', async () => {
    const screen = await mountComponent()

    await rows(screen)[0]!.trigger('keydown', { key: 'Enter' })
    await rows(screen)[1]!.trigger('keydown', { key: ' ' })

    expect(screen.get('[role="region"]').text()).toContain('2 selecionada(s)')
  })

  it('clicar nos botões de editar/excluir da linha não altera a seleção', async () => {
    const screen = await mountComponent()

    await rows(screen)[0]!.get('button[aria-label="Editar Compra a1"]').trigger('click')

    expect(screen.find('[role="region"]').exists()).toBe(false)
  })

  it('a barra "Ações em lote" só aparece com ao menos uma transação marcada', async () => {
    const screen = await mountComponent()
    expect(screen.find('[role="region"]').exists()).toBe(false)

    await rows(screen)[0]!.trigger('click')

    const bar = screen.get('[role="region"]')
    expect(bar.attributes('aria-label')).toBe('Ações em lote')
    expect(bar.text()).toContain('1 selecionada')
    expect(button(screen, 'Editar')).toBeDefined()
    expect(button(screen, 'Remover')).toBeDefined()
  })

  it('Selecionar todas marca tudo e Limpar desmarca', async () => {
    const screen = await mountComponent()
    await rows(screen)[0]!.trigger('click')

    await selectAll(screen)
    expect(rows(screen).every((row) => row.attributes('aria-selected') === 'true')).toBe(true)
    expect(screen.get('[role="region"]').text()).toContain('2 selecionada(s)')

    await button(screen, 'Limpar')!.trigger('click')
    expect(screen.find('[role="region"]').exists()).toBe(false)
  })

  it('Selecionar todas respeita o filtro em exibição', async () => {
    const screen = await mountComponent()
    useCreditCardStore().filterByType('LAZER')
    await flushPromises()
    await rows(screen)[0]!.trigger('click')

    await selectAll(screen)

    expect(screen.get('[role="region"]').text()).toContain('1 selecionada')
  })

  it('trocar de cartão limpa a seleção', async () => {
    const screen = await mountComponent()
    await rows(screen)[0]!.trigger('click')
    await selectAll(screen)

    useCreditCardStore().select('B')
    await flushPromises()

    expect(screen.find('[role="region"]').exists()).toBe(false)
  })

  it('Remover pede uma única confirmação com a quantidade e remove tudo numa chamada', async () => {
    const screen = await mountComponent()
    await rows(screen)[0]!.trigger('click')
    await selectAll(screen)

    await button(screen, 'Remover')!.trigger('click')
    expect(screen.text()).toContain('Excluir 2 transações')

    await button(screen, 'Excluir')!.trigger('click')
    await flushPromises()

    expect(removeBatch).toHaveBeenCalledTimes(1)
    expect(removeBatch).toHaveBeenCalledWith('A', ['a1', 'a2'], {})
  })

  it('Remover com meses seguintes alterados (409) pede confirmação e reenvia com confirm', async () => {
    removeBatch.mockRejectedValueOnce(new EditedMonthsError(['2026-11']))
    const screen = await mountComponent()
    await rows(screen)[0]!.trigger('click')
    await selectAll(screen)
    await button(screen, 'Remover')!.trigger('click')
    await button(screen, 'Excluir')!.trigger('click')
    await flushPromises()

    expect(screen.text()).toContain('Meses seguintes alterados')
    expect(screen.text()).toContain('Novembro de 2026')

    await button(screen, 'Remover mesmo assim')!.trigger('click')
    await flushPromises()

    expect(removeBatch).toHaveBeenCalledTimes(2)
    expect(removeBatch).toHaveBeenLastCalledWith('A', ['a1', 'a2'], { confirm: true })
  })

  it('Editar abre o formulário e envia só o que foi escolhido', async () => {
    const screen = await mountComponent()
    await rows(screen)[0]!.trigger('click')
    await button(screen, 'Editar')!.trigger('click')

    const select = screen.findAll('select').find((item) => item.text().includes('Manter o tipo atual'))!
    await select.setValue('CONTA')
    await screen.find('form button[type="submit"]').trigger('submit')
    await flushPromises()

    expect(updateBatch).toHaveBeenCalledWith('A', { ids: ['a1'], type: 'CONTA' }, {})
  })

  it('falha no lote mostra o erro e mantém a seleção', async () => {
    removeBatch.mockRejectedValueOnce(new Error('Falha no lote'))
    const screen = await mountComponent()
    await rows(screen)[0]!.trigger('click')
    await selectAll(screen)
    await button(screen, 'Remover')!.trigger('click')
    await button(screen, 'Excluir')!.trigger('click')
    await flushPromises()

    expect(useCreditCardStore().error).toBe('Falha no lote')
    expect(screen.find('[role="region"]').text()).toContain('2 selecionada(s)')
  })
})
