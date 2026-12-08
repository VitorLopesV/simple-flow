import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import Tasks from '@/pages/Tasks.vue'
import { areaService } from '@/services/areaService'
import { superTaskService } from '@/services/superTaskService'
import { taskService } from '@/services/taskService'
import type { Area } from '@/types/area'
import type { Task } from '@/types/task'

vi.mock('@/services/areaService', () => ({ areaService: { list: vi.fn() } }))
vi.mock('@/services/taskService', () => ({ taskService: { list: vi.fn() } }))
vi.mock('@/services/superTaskService', () => ({ superTaskService: { list: vi.fn() } }))
vi.mock('@/composables/useNotify', () => ({ notify: { error: vi.fn(), success: vi.fn() } }))

function area(id: string, name: string, system = false): Area {
  return { id, name, color: '#22c55e', system, createdAt: '2026-11-01T00:00:00.000Z' }
}

function task(id: string, areaId: string, title: string): Task {
  return {
    id,
    areaId,
    title,
    day: null,
    time: null,
    estimateMinutes: null,
    difficulty: null,
    priority: null,
    notes: null,
    archived: false,
    done: false,
    completedAt: null,
    sprintId: null,
    superTaskId: null,
  } as unknown as Task
}

async function mountPage(areas: Area[], tasks: Task[]) {
  setActivePinia(createPinia())
  vi.mocked(areaService.list).mockResolvedValue(areas)
  vi.mocked(taskService.list).mockResolvedValue(tasks)
  vi.mocked(superTaskService.list).mockResolvedValue([])
  const wrapper = mount(Tasks)
  await flushPromises()
  return wrapper
}

describe('Tasks (áreas em colunas)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra uma coluna por área, identificada pelo nome, e deixa a Rotina de fora', async () => {
    const wrapper = await mountPage(
      [area('a1', 'Trabalho'), area('a2', 'Faculdade'), area('r', 'Rotina', true)],
      [task('t1', 'a1', 'Relatório')],
    )
    const columns = wrapper.findAll('[data-testid="area-columns"] > li')
    expect(columns).toHaveLength(2)
    expect(columns[0]!.attributes('aria-labelledby')).toBe('area-title-a1')
    expect(wrapper.get('#area-title-a1').text()).toBe('Trabalho')
    expect(wrapper.text()).not.toContain('Rotina')
    expect(columns[0]!.classes()).toContain('lg:w-80')
    expect(columns[0]!.get('[data-testid="task-t1"]').text()).toContain('Relatório')
  })

  it('o cabeçalho e o campo de adicionar ficam fora da área que rola', async () => {
    const wrapper = await mountPage([area('a1', 'Trabalho')], [task('t1', 'a1', 'Relatório')])
    const column = wrapper.get('[data-testid="area-a1"]')
    const scroller = column.get('.overflow-y-auto')
    // Posicionado: contém os textos sr-only (absolute) dentro do clip da coluna.
    expect(scroller.classes()).toContain('relative')
    expect(scroller.find('h2').exists()).toBe(false)
    expect(scroller.find('form').exists()).toBe(false)
    expect(scroller.find('[data-testid="task-t1"]').exists()).toBe(true)
    expect(column.find('form').exists()).toBe(true)
  })

  it('área sem tarefas mostra a mensagem dentro da coluna', async () => {
    const wrapper = await mountPage([area('a1', 'Trabalho')], [])
    expect(wrapper.get('[data-testid="area-a1"]').text()).toContain('Nenhuma tarefa nesta área ainda.')
  })

  it('no celular as abas trocam a área mostrada', async () => {
    const wrapper = await mountPage([area('a1', 'Trabalho'), area('a2', 'Faculdade')], [])
    const tablist = wrapper.get('[role="tablist"]')
    expect(tablist.findAll('[role="tab"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="tab-area-a1"]').attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[data-testid="area-a1"]').classes()).not.toContain('hidden')
    expect(wrapper.get('[data-testid="area-a2"]').classes()).toContain('hidden')

    await wrapper.get('[data-testid="tab-area-a2"]').trigger('click')
    expect(wrapper.get('[data-testid="tab-area-a2"]').attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[data-testid="area-a1"]').classes()).toContain('hidden')
    expect(wrapper.get('[data-testid="area-a2"]').classes()).not.toContain('hidden')
  })

  it('sem áreas mostra o estado vazio e nenhuma aba', async () => {
    const wrapper = await mountPage([area('r', 'Rotina', true)], [])
    expect(wrapper.text()).toContain('Você ainda não criou áreas')
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="area-columns"]').exists()).toBe(false)
  })
})
