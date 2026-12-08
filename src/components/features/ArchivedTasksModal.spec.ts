import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import ArchivedTasksModal from '@/components/features/ArchivedTasksModal.vue'
import type { Area } from '@/types/area'
import type { Task } from '@/types/task'

const AREAS: Area[] = [{ id: 'a1', name: 'Trabalho', color: '#22c55e', system: false, createdAt: '' }]

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    areaId: 'a1',
    title: `Tarefa ${id}`,
    archived: true,
    archivedAt: '2026-11-05T10:00:00.000Z',
    superTaskId: null,
    ...overrides,
  } as unknown as Task
}

type Props = InstanceType<typeof ArchivedTasksModal>['$props']

function mountModal(props: Partial<Props> = {}) {
  return mount(ArchivedTasksModal, {
    props: {
      open: true,
      tasks: [],
      areas: AREAS,
      superTaskNames: { s1: 'Projeto X' },
      loading: false,
      loaded: true,
      error: null,
      ...props,
    },
    attachTo: document.body,
  })
}

const dialog = () => document.body.querySelector('[role="dialog"]')!

describe('ArchivedTasksModal', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.body.style.overflow = ''
  })

  it('mostra o carregando antes da primeira resposta', () => {
    const wrapper = mountModal({ loaded: false, loading: true })
    expect(dialog().querySelector('[role="status"]')).not.toBeNull()
    wrapper.unmount()
  })

  it('mostra o estado vazio', () => {
    const wrapper = mountModal()
    expect(dialog().textContent).toContain('Nenhuma tarefa arquivada.')
    wrapper.unmount()
  })

  it('mostra o erro com "Tentar novamente", que emite retry', async () => {
    const wrapper = mountModal({ loaded: false, error: 'Falhou' })
    const box = dialog().querySelector('[data-testid="archived-error"]')!
    expect(box.getAttribute('role')).toBe('alert')
    ;(box.querySelector('button') as HTMLElement).click()
    expect(wrapper.emitted('retry')).toHaveLength(1)
    wrapper.unmount()
  })

  it('lista título, área com a cor e a Super task da tarefa', () => {
    const wrapper = mountModal({ tasks: [task('1', { superTaskId: 's1' }), task('2')] })
    const first = dialog().querySelector('[data-testid="archived-1"]')!
    expect(first.textContent).toContain('Tarefa 1')
    expect(first.querySelector('[data-testid="archived-area"]')!.textContent).toContain('Trabalho')
    expect(first.querySelector('[data-testid="archived-super-task"]')!.textContent).toContain('Projeto X')
    expect(dialog().querySelector('[data-testid="archived-2"] [data-testid="archived-super-task"]')).toBeNull()
    expect((first.querySelector('[data-testid="archived-area"] span') as HTMLElement).style.backgroundColor).not.toBe('')
    wrapper.unmount()
  })

  it('Desarquivar emite unarchive com a tarefa e fica desabilitado enquanto ocupado', async () => {
    const t = task('1')
    const wrapper = mountModal({ tasks: [t] })
    ;(dialog().querySelector('[data-testid="unarchive-task"]') as HTMLElement).click()
    expect(wrapper.emitted('unarchive')?.[0]).toEqual([t])
    await wrapper.setProps({ busy: true })
    expect((dialog().querySelector('[data-testid="unarchive-task"]') as HTMLButtonElement).disabled).toBe(true)
    wrapper.unmount()
  })

  it('quando a carga termina, leva o foco para dentro do modal', async () => {
    const wrapper = mountModal({ loaded: false, loading: true })
    ;(document.activeElement as HTMLElement | null)?.blur()
    await wrapper.setProps({ loaded: true, loading: false, tasks: [task('1')] })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(dialog().contains(document.activeElement)).toBe(true)
    wrapper.unmount()
  })
})