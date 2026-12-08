import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Sprint from '@/pages/Sprint.vue'
import { sprintService } from '@/services/sprintService'

vi.mock('@/services/sprintService', () => ({
  sprintService: {
    get: vi.fn(),
    getScoreboard: vi.fn(),
    listTasks: vi.fn(),
    listHistory: vi.fn(),
  },
}))
vi.mock('@/services/superTaskService', () => ({ superTaskService: { list: vi.fn().mockResolvedValue([]) } }))
vi.mock('@/composables/useNotify', () => ({ notify: { error: vi.fn(), success: vi.fn() } }))

function mountPage() {
  setActivePinia(createPinia())
  // O carregamento da semana não interessa aqui: fica pendente e o cabeçalho já aparece.
  vi.mocked(sprintService.get).mockReturnValue(new Promise(() => {}))
  vi.mocked(sprintService.getScoreboard).mockReturnValue(new Promise(() => {}))
  vi.mocked(sprintService.listHistory).mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0, totalPages: 0 })
  return mount(Sprint, { attachTo: document.body })
}

describe('Sprint (cabeçalho)', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => {
    document.body.innerHTML = ''
    document.body.style.overflow = ''
  })

  it('não tem mais o seletor Semana | Histórico e mantém o de sprint abaixo dos botões', () => {
    const wrapper = mountPage()
    expect(wrapper.find('[aria-label="Seção do sprint"]').exists()).toBe(false)
    const groups = wrapper.findAll('[role="group"]')
    expect(groups).toHaveLength(1)
    expect(groups[0]!.attributes('aria-label')).toBe('Sprint exibido')
    expect(groups[0]!.classes()).toContain('h-11')
    expect(groups[0]!.text()).toContain('Sprint atual')
    expect(groups[0]!.text()).toContain('Próximo sprint')
    wrapper.unmount()
  })

  it('o botão Histórico tem a mesma altura do Adicionar tarefa e aria-haspopup', () => {
    const wrapper = mountPage()
    const history = wrapper.find('[data-testid="open-history"]')
    expect(history.text()).toBe('Histórico')
    expect(history.attributes('aria-haspopup')).toBe('dialog')
    expect(history.classes()).toContain('!h-11')
    const add = wrapper.findAll('button').find((button) => button.text() === 'Adicionar tarefa')!
    expect(add.classes()).toContain('!h-11')
    wrapper.unmount()
  })

  it('abre o histórico em um modal e devolve o foco ao botão ao fechar', async () => {
    const wrapper = mountPage()
    const button = wrapper.find('[data-testid="open-history"]')
    ;(button.element as HTMLElement).focus()
    await button.trigger('click')
    await flushPromises()
    const dialog = document.body.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain('Histórico de sprints')
    expect(dialog.textContent).toContain('Nenhum sprint fechado ainda')

    ;(dialog.querySelector('[data-close]') as HTMLElement).click()
    await flushPromises()
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(button.element)
    wrapper.unmount()
  })
})
