import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import IncomeExpenseChart from '@/components/features/IncomeExpenseChart.vue'
import StatisticsChart from '@/components/features/StatisticsChart.vue'
import { useTheme } from '@/composables/useTheme'
import { dashboardService } from '@/services/dashboardService'
import { expenseService } from '@/services/expenseService'
import type { DashboardSummary } from '@/types/dashboard'

vi.mock('@/services/dashboardService', () => ({ dashboardService: { summary: vi.fn() } }))
vi.mock('@/services/expenseService', () => ({ expenseService: { summary: vi.fn() } }))

const summaryMock = vi.mocked(dashboardService.summary)

const POINTS = ['mar/26', 'abr/26', 'mai/26', 'jun/26', 'jul/26', 'ago/26']

function points(values: number[]) {
  return POINTS.map((label, index) => ({ label, value: values[index] ?? 0 }))
}

function summary(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
  return {
    totalIncome: 1000,
    totalExpenses: 350,
    balance: 650,
    totalInvoices: 0,
    incomeChange: 0,
    expenseChange: 0,
    incomeSeries: points([0, 0, 0, 0, 0, 1000]),
    expenseSeries: points([0, 0, 0, 0, 0, 350]),
    expensesByCategory: [],
    incomeByCategory: [],
    recentTransactions: [],
    ...overrides,
  }
}

let wrapper: VueWrapper | undefined

async function mountChart(data: DashboardSummary) {
  summaryMock.mockResolvedValue(data)
  wrapper = mount(IncomeExpenseChart, { global: { stubs: { StatisticsChart: true } } })
  await flushPromises()
  return wrapper
}

function barSeries(screen: VueWrapper) {
  return screen.findComponent(StatisticsChart).props('series')
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(expenseService.summary).mockResolvedValue({
    total: 0,
    count: 0,
    average: 0,
    paidTotal: 0,
    pendingTotal: 0,
    previousMonthTotal: 0,
    byCategory: [],
    byType: [],
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  useTheme().setTheme('dark')
  vi.clearAllMocks()
})

describe('IncomeExpenseChart', () => {
  it('separa entradas, saídas sem cartão e cartões', async () => {
    const screen = await mountChart(
      summary({
        incomeSeries: points([0, 0, 0, 0, 600, 1500]),
        expenseSeries: points([0, 0, 0, 50, 400, 1200]),
        invoiceSeries: points([0, 0, 0, 0, 100, 450]),
      }),
    )

    const series = barSeries(screen)

    expect(series.map((item: { name: string }) => item.name)).toEqual(['Entradas', 'Saídas', 'Cartões'])
    expect(series[0].data).toEqual([0, 0, 0, 0, 600, 1500])
    // A fatura já está somada nas saídas: é subtraída para não aparecer duas vezes.
    expect(series[1].data).toEqual([0, 0, 0, 50, 300, 750])
    expect(series[2].data).toEqual([0, 0, 0, 0, 100, 450])
  })

  it('troca as cores das séries com o tema, sem recarregar', async () => {
    const screen = await mountChart(summary())
    const colors = () => barSeries(screen).map((item: { color: string }) => item.color)
    expect(colors()).toEqual(['#10b981', '#f43f5e', '#f59e0b'])

    useTheme().setTheme('light')
    await flushPromises()

    expect(colors()).toEqual(['#059669', '#e11d48', '#d97706'])
  })

  it('trata backend sem invoiceSeries como sem cartão', async () => {
    const screen = await mountChart(summary({ expenseSeries: points([0, 0, 0, 0, 0, 350]) }))

    const series = barSeries(screen)

    expect(series[1].data).toEqual([0, 0, 0, 0, 0, 350])
    expect(series[2].data).toEqual([0, 0, 0, 0, 0, 0])
  })
})
