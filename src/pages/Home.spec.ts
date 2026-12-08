import { flushPromises, mount, RouterLinkStub, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Home from '@/pages/Home.vue'
import { homeService } from '@/services/homeService'
import { notificationService } from '@/services/notificationService'
import { dashboardService } from '@/services/dashboardService'
import { expenseService } from '@/services/expenseService'
import { taskService } from '@/services/taskService'
import type { DashboardSummary } from '@/types/dashboard'
import type { HomeOccurrence, HomeSummary, HomeTask } from '@/types/home'

vi.mock('@/services/homeService', () => ({ homeService: { summary: vi.fn() } }))
vi.mock('@/services/notificationService', () => ({ notificationService: { list: vi.fn() } }))
vi.mock('@/services/dashboardService', () => ({ dashboardService: { summary: vi.fn() } }))
vi.mock('@/services/expenseService', () => ({ expenseService: { summary: vi.fn() } }))
vi.mock('@/services/taskService', () => ({ taskService: { complete: vi.fn() } }))

const summaryMock = vi.mocked(homeService.summary)
const completeTaskMock = vi.mocked(taskService.complete)
const alertsMock = vi.mocked(notificationService.list)

function occurrence(id: string, name: string, overrides: Partial<HomeOccurrence> = {}): HomeOccurrence {
  return { id, name, date: '2026-11-18', time: null, done: false, completedAt: null, ...overrides }
}

function homeTask(id: string, overrides: Partial<HomeTask> = {}): HomeTask {
  return {
    id,
    title: `Tarefa ${id}`,
    areaId: 'a1',
    day: '2026-11-18',
    time: null,
    estimateMinutes: 60,
    difficulty: 'MEDIA',
    priority: 'ALTA',
    inSprint: true,
    done: false,
    completedAt: null,
    overdue: false,
    ...overrides,
  }
}

function summary(overrides: Partial<HomeSummary> = {}): HomeSummary {
  return {
    today: '2026-11-18',
    weekend: false,
    week: { start: '2026-11-16', end: '2026-11-22' },
    mission: {
      total: 2,
      completed: 1,
      occurrences: [occurrence('o1', 'Treinar', { done: true, time: '07:00' }), occurrence('o2', 'Ler 20 páginas')],
    },
    todayTasks: [homeTask('t1', { time: '09:00' }), homeTask('t2', { overdue: true, time: '08:00' })],
    scoreboard: {
      sprintId: 'spr_1',
      startDate: '2026-11-16',
      endDate: '2026-11-20',
      closed: false,
      closedAt: null,
      total: 100,
      done: 45,
      percentage: 45,
      bonus: false,
      reward: 'Jantar fora',
    },
    weekBills: {
      total: 350.5,
      count: 2,
      bills: [
        { id: 'sai_1', description: 'Luz', amount: 150.5, dueDate: '2026-11-17', overdue: true, automatic: false, categoryId: 'c', paymentMethod: 'BOLETO' },
        { id: 'sai_fat_1', description: 'Fatura – Itaú', amount: 200, dueDate: '2026-11-20', overdue: false, automatic: true, categoryId: 'c', paymentMethod: 'CARTAO_CREDITO' },
      ],
    },
    finances: {
      referenceMonth: '2026-11',
      totalIncome: 5000,
      totalExpenses: 3200,
      balance: 1800,
      totalInvoices: 800,
      incomeChange: 0.1,
      expenseChange: -0.05,
      incomeSeries: [],
      expenseSeries: [],
    },
    reminders: [],
    ...overrides,
  }
}

let wrapper: VueWrapper | undefined

async function mountHome(data: HomeSummary = summary()) {
  summaryMock.mockResolvedValue(data)
  wrapper = mount(Home, {
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } },
  })
  await flushPromises()
  return wrapper
}

const byTestId = (screen: VueWrapper, id: string) => screen.find(`[data-testid="${id}"]`)

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  alertsMock.mockResolvedValue([])
  vi.mocked(dashboardService.summary).mockReturnValue(new Promise(() => {}))
  vi.mocked(expenseService.summary).mockResolvedValue({ byType: [] } as never)
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('Home', () => {
  it('mostra o esqueleto enquanto carrega', async () => {
    summaryMock.mockReturnValue(new Promise(() => {}))
    wrapper = mount(Home, { global: { stubs: { RouterLink: RouterLinkStub } } })

    await wrapper.vm.$nextTick()

    expect(byTestId(wrapper, 'home-loading').exists()).toBe(true)
  })

  it('erro ao carregar: mostra a mensagem e tenta de novo', async () => {
    summaryMock.mockRejectedValueOnce(new Error('x'))
    wrapper = mount(Home, { global: { stubs: { RouterLink: RouterLinkStub } } })
    await flushPromises()

    expect(byTestId(wrapper, 'home-error').find('[role="alert"]').exists()).toBe(true)

    summaryMock.mockResolvedValueOnce(summary())
    await byTestId(wrapper, 'home-error').find('button').trigger('click')
    await flushPromises()

    expect(byTestId(wrapper, 'home-tasks').exists()).toBe(true)
  })

  it('mostra os blocos: tarefas de hoje, gráfico de entradas x saídas e placar com recompensa', async () => {
    const screen = await mountHome()

    expect(byTestId(screen, 'home-tasks').exists()).toBe(true)
    expect(byTestId(screen, 'income-expense-chart').exists()).toBe(true)
    expect(byTestId(screen, 'home-mission').exists()).toBe(false)
    expect(byTestId(screen, 'home-bills').exists()).toBe(false)
    expect(byTestId(screen, 'home-finances').exists()).toBe(false)
    expect(byTestId(screen, 'scoreboard-points').text()).toContain('45')
    expect(byTestId(screen, 'scoreboard-reward').text()).toContain('Jantar fora')
  })

  it('o placar da Home não mostra o detalhe de rotina e tarefas', async () => {
    const screen = await mountHome()

    expect(byTestId(screen, 'scoreboard-routine').exists()).toBe(false)
  })

  it('selo de bônus vem do campo bonus, não do percentual', async () => {
    const screen = await mountHome(summary({ scoreboard: { ...summary().scoreboard, percentage: 90, bonus: false } }))
    expect(byTestId(screen, 'bonus-badge').exists()).toBe(false)

    wrapper!.unmount()
    const withBonus = await mountHome(summary({ scoreboard: { ...summary().scoreboard, percentage: 89.96, bonus: true } }))
    expect(byTestId(withBonus, 'bonus-badge').exists()).toBe(true)
  })

  it('tarefas de hoje na ordem recebida, com selo de atraso', async () => {
    const screen = await mountHome()

    const items = screen.findAll('[data-testid="task-item"]')
    expect(items).toHaveLength(2)
    expect(items[0]!.text()).toContain('09:00')
    expect(items[1]!.find('[data-testid="task-overdue"]').exists()).toBe(true)
  })

  it('tarefa só planejada (fora do sprint) avisa que não pontua', async () => {
    const screen = await mountHome(summary({ todayTasks: [homeTask('t3', { inSprint: false })] }))

    expect(byTestId(screen, 'task-not-in-sprint').exists()).toBe(true)
  })

  it('tarefas concluídas aparecem marcadas com check; as pendentes, sem', async () => {
    const screen = await mountHome(
      summary({ todayTasks: [homeTask('t1', { done: true, completedAt: '2026-11-18T10:00:00Z' }), homeTask('t2')] }),
    )

    const items = screen.findAll('[data-testid="task-item"]')
    expect(items).toHaveLength(2)
    expect(items[0]!.find('[data-testid="task-check"]').exists()).toBe(true)
    expect(items[1]!.find('[data-testid="task-check"]').exists()).toBe(false)
  })

  it('sem tarefas, mostra o estado vazio', async () => {
    const screen = await mountHome(summary({ todayTasks: [] }))

    expect(byTestId(screen, 'tasks-empty').exists()).toBe(true)
  })
})

describe('Home: concluir com confirmação', () => {
  it('concluir uma tarefa abre a confirmação e só conclui ao confirmar', async () => {
    completeTaskMock.mockResolvedValue({} as never)
    const screen = await mountHome()

    await screen.get('[aria-label="Concluir Tarefa t1"]').trigger('click')
    await flushPromises()
    expect(completeTaskMock).not.toHaveBeenCalled()
    const dialog = document.body.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain('Essa ação não pode ser desfeita')

    const confirm = [...dialog.querySelectorAll('button')].find((button) => button.textContent?.trim() === 'Concluir')!
    confirm.click()
    await flushPromises()

    expect(completeTaskMock).toHaveBeenCalledWith('t1')
    expect(summaryMock).toHaveBeenCalledTimes(2)
    // Concluir pode apagar um alerta: o sino é recarregado.
    expect(alertsMock).toHaveBeenCalled()
  })

  it('tarefa atrasada avisa que concluir agora vale 20% dos pontos', async () => {
    const screen = await mountHome()

    await screen.get('[aria-label="Concluir Tarefa t2"]').trigger('click')
    await flushPromises()

    expect(document.body.querySelector('[data-testid="late-warning"]')?.textContent).toContain('20%')
  })

  it('cancelar não conclui nada', async () => {
    const screen = await mountHome()

    await screen.get('[aria-label="Concluir Tarefa t1"]').trigger('click')
    await flushPromises()
    const cancel = [...document.body.querySelectorAll('[role="dialog"] button')].find((button) => button.textContent?.trim() === 'Cancelar')!
    ;(cancel as HTMLElement).click()
    await flushPromises()

    expect(completeTaskMock).not.toHaveBeenCalled()
  })

  it('falha ao concluir mantém a tela e não fecha a confirmação em silêncio', async () => {
    completeTaskMock.mockRejectedValue(new Error('x'))
    const screen = await mountHome()

    await screen.get('[aria-label="Concluir Tarefa t1"]').trigger('click')
    await flushPromises()
    const confirm = [...document.body.querySelectorAll('[role="dialog"] button')].find((button) => button.textContent?.trim() === 'Concluir')!
    ;(confirm as HTMLElement).click()
    await flushPromises()

    expect(completeTaskMock).toHaveBeenCalled()
    expect(byTestId(screen, 'home-tasks').exists()).toBe(true)
    expect(summaryMock).toHaveBeenCalledTimes(1)
  })
})

describe('Home: aviso de domingo', () => {
  it('no domingo (America/Sao_Paulo) mostra o aviso de planejamento com o link para o Sprint', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-22T15:00:00Z'))

    const screen = await mountHome()

    expect(byTestId(screen, 'planning-reminder').exists()).toBe(true)
    expect(byTestId(screen, 'planning-link').exists()).toBe(true)
  })

  it('fora do domingo o aviso não aparece', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-18T15:00:00Z'))

    const screen = await mountHome()

    expect(byTestId(screen, 'planning-reminder').exists()).toBe(false)
  })
})

describe('valores do mês acima do gráfico', () => {
  function dashboardSummary(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
    return {
      totalIncome: 5000,
      totalExpenses: 3200,
      balance: 1800,
      totalInvoices: 800,
      incomeChange: 0.1,
      expenseChange: -0.05,
      incomeSeries: [],
      expenseSeries: [],
      expensesByCategory: [],
      incomeByCategory: [],
      recentTransactions: [],
      ...overrides,
    }
  }

  it('mostra os três cards (Entradas, Saídas, Faturas de cartão) antes do gráfico, na mesma coluna', async () => {
    vi.mocked(dashboardService.summary).mockResolvedValue(dashboardSummary())
    const screen = await mountHome()
    await flushPromises()

    const cards = byTestId(screen, 'home-finance-cards')
    expect(cards.text()).toContain('Entradas')
    expect(cards.text()).toContain('Saídas')
    expect(cards.text()).toContain('Faturas de cartão')
    expect(cards.text()).toContain('5.000,00')
    expect(cards.text()).toContain('3.200,00')
    expect(cards.text()).toContain('800,00')

    const column = cards.element.parentElement!
    expect(column.contains(byTestId(screen, 'income-expense-chart').element)).toBe(true)
    expect(cards.element.compareDocumentPosition(byTestId(screen, 'income-expense-chart').element)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  it('mostra a variação em relação ao mês anterior e o peso da fatura nas saídas', async () => {
    vi.mocked(dashboardService.summary).mockResolvedValue(dashboardSummary())
    const screen = await mountHome()
    await flushPromises()

    const text = byTestId(screen, 'home-finance-cards').text()
    expect(text).toContain('25')
    expect(text).toContain('das saídas do mês')
    expect(text).toContain('10')
  })

  it('sem fatura no mês, o card de cartão avisa que nenhuma vence', async () => {
    vi.mocked(dashboardService.summary).mockResolvedValue(dashboardSummary({ totalInvoices: 0 }))
    const screen = await mountHome()
    await flushPromises()

    expect(byTestId(screen, 'home-finance-cards').text()).toContain('nenhuma fatura vence neste mês')
  })

  it('mostra o esqueleto nos cards enquanto o resumo carrega', async () => {
    const screen = await mountHome()

    expect(byTestId(screen, 'home-finance-cards').text()).not.toContain('R$')
    expect(byTestId(screen, 'home-finance-cards').findAll('[class*="animate-pulse"], [aria-busy="true"]').length).toBeGreaterThan(0)
  })
})
