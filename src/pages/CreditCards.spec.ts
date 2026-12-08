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

  const checkboxes = (screen: VueWrapper) => screen.findAll('tbody input[type="checkbox"]')
  const button = (screen: VueWrapper, text: string) =>
    screen.findAll('button').find((item) => item.text() === text)

  beforeEach(() => {
    updateBatch.mockResolvedValue([])
    removeBatch.mockResolvedValue(undefined)
  })

  it('cada transação tem um checkbox com aria-label descrevendo a transação', async () => {
    const screen = await mountComponent()

    const labels = checkboxes(screen).map((item) => item.attributes('aria-label'))

    expect(labels).toHaveLength(2)
    expect(labels[0]).toContain('Compra a1')
    expect(labels[0]).toContain('R$')
  })

  it('a barra de ações só aparece com ao menos uma transação marcada', async () => {
    const screen = await mountComponent()
    expect(screen.find('[role="region"]').exists()).toBe(false)

    await checkboxes(screen)[0]!.setValue(true)

    const bar = screen.find('[role="region"]')
    expect(bar.text()).toContain('1 selecionada')
    expect(button(screen, 'Editar')).toBeDefined()
    expect(button(screen, 'Remover')).toBeDefined()
  })

  it('Selecionar todos marca tudo e vira Desmarcar todos', async () => {
    const screen = await mountComponent()

    await button(screen, 'Selecionar todos')!.trigger('click')

    expect(checkboxes(screen).every((item) => (item.element as HTMLInputElement).checked)).toBe(true)
    expect(screen.find('[role="region"]').text()).toContain('2 selecionadas')

    await button(screen, 'Desmarcar todos')!.trigger('click')
    expect(checkboxes(screen).some((item) => (item.element as HTMLInputElement).checked)).toBe(false)
  })

  it('Selecionar todos respeita o filtro em exibição', async () => {
    const screen = await mountComponent()
    useCreditCardStore().filterByType('LAZER')
    await flushPromises()

    await button(screen, 'Selecionar todos')!.trigger('click')

    expect(screen.find('[role="region"]').text()).toContain('1 selecionada')
  })

  it('trocar de cartão limpa a seleção', async () => {
    const screen = await mountComponent()
    await button(screen, 'Selecionar todos')!.trigger('click')

    useCreditCardStore().select('B')
    await flushPromises()

    expect(screen.find('[role="region"]').exists()).toBe(false)
  })

  it('Remover pede uma única confirmação com a quantidade e remove tudo numa chamada', async () => {
    const screen = await mountComponent()
    await button(screen, 'Selecionar todos')!.trigger('click')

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
    await button(screen, 'Selecionar todos')!.trigger('click')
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
    await checkboxes(screen)[0]!.setValue(true)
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
    await button(screen, 'Selecionar todos')!.trigger('click')
    await button(screen, 'Remover')!.trigger('click')
    await button(screen, 'Excluir')!.trigger('click')
    await flushPromises()

    expect(useCreditCardStore().error).toBe('Falha no lote')
    expect(screen.find('[role="region"]').text()).toContain('2 selecionadas')
  })
})
