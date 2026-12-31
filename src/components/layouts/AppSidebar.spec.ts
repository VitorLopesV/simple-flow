import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'

import UserMenu from '@/components/features/UserMenu.vue'
import AppSidebar from '@/components/layouts/AppSidebar.vue'

const stub = { render: () => null }

async function mountSidebar(initialPath: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['home', 'dashboard', 'incomes', 'expenses', 'cards', 'tasks', 'routine', 'sprint'].map((name) => ({
      path: `/${name}`,
      name,
      component: stub,
    })),
  })
  await router.push(initialPath)
  await router.isReady()
  return mount(AppSidebar, { props: { open: true }, global: { plugins: [router, createPinia()] } })
}

describe('AppSidebar', () => {
  it('mostra o menu do usuário no rodapé, fora da navegação que rola', async () => {
    const wrapper = await mountSidebar('/home')

    const userMenu = wrapper.findComponent(UserMenu)
    expect(userMenu.exists()).toBe(true)
    expect(wrapper.find('nav').element.contains(userMenu.element)).toBe(false)
  })

  it('agrupa os itens por módulo, com Início no topo', async () => {
    const wrapper = await mountSidebar('/home')

    const sections = wrapper.findAll('nav section')
    expect(sections[0]?.text()).toBe('Início')
    expect(sections[0]?.find('h2').exists()).toBe(false)
    expect(sections[1]?.find('h2').text()).toBe('Finanças')
    expect(sections[1]?.findAll('a').map((a) => a.text())).toEqual([
      'Dashboard',
      'Entradas',
      'Saídas',
      'Cartões',
    ])
  })

  it('associa o título do grupo à seção por aria-labelledby', async () => {
    const wrapper = await mountSidebar('/home')

    const section = wrapper.findAll('nav section')[1]!
    const heading = section.find('h2')
    expect(section.attributes('aria-labelledby')).toBe(heading.attributes('id'))
  })

  it('marca apenas o item da rota ativa com aria-current', async () => {
    const wrapper = await mountSidebar('/incomes')

    const current = wrapper.findAll('a[aria-current="page"]')
    expect(current).toHaveLength(1)
    expect(current[0]?.text()).toBe('Entradas')
  })

  it('a logo leva para a Home', async () => {
    const wrapper = await mountSidebar('/cards')

    expect(wrapper.find('aside a').attributes('href')).toBe('/home')
  })

  it('a logo tem só zoom discreto no hover, sem brilho, anel de foco e zoom só sem prefers-reduced-motion', async () => {
    const wrapper = await mountSidebar('/home')

    const classes = wrapper.find('aside a').classes()
    expect(classes).toEqual(expect.arrayContaining(['motion-safe:hover:scale-102', 'focus-visible:ring-2']))
    expect(classes.join(' ')).not.toContain('drop-shadow')
    const scales = classes.filter((name) => name.includes('scale-'))
    expect(scales.every((name) => name.startsWith('motion-safe:'))).toBe(true)
  })

  it('os botões do menu usam o mesmo zoom discreto da logo no hover e no foco', async () => {
    const wrapper = await mountSidebar('/home')

    for (const link of wrapper.findAll('nav a')) {
      expect(link.classes()).toEqual(
        expect.arrayContaining(['motion-safe:hover:scale-102', 'motion-safe:focus-visible:scale-102']),
      )
    }
  })

  it('dimensiona logo, ícones e espaçamentos por variáveis fluidas, sem tamanhos fixos', async () => {
    const wrapper = await mountSidebar('/home')

    const html = wrapper.find('aside').html()
    expect(html).toContain('size-(--sidebar-logo)')
    expect(html).toContain('size-(--sidebar-icon)')
    expect(html).toContain('py-(--sidebar-item-pad-y)')
    expect(html).not.toMatch(/size-\[(30|90)px\]/)
  })

  it('separa os grupos só com espaço fluido, sem linha divisória, e mantém o rótulo colado aos itens', async () => {
    const wrapper = await mountSidebar('/home')

    const nav = wrapper.find('nav')
    expect(nav.classes()).toContain('gap-(--sidebar-nav-gap)')
    expect(nav.classes()).toContain('overflow-y-auto')
    expect(nav.find('hr').exists()).toBe(false)
    expect(nav.html()).not.toMatch(/divide-|border-t|border-b/)
    expect(nav.find('h2').classes()).toContain('mb-1')
  })

  it('Organização bloqueada: itens ficam cinza, sem link, com aria-disabled e selo "Em breve"', async () => {
    const wrapper = await mountSidebar('/home')

    const section = wrapper.findAll('nav section')[2]!
    expect(section.findAll('a')).toHaveLength(0)
    const items = section.findAll('[aria-disabled="true"]')
    expect(items.map((item) => item.text().replace(/\s+/g, ' '))).toEqual(['Tarefas Em breve', 'Rotina Em breve', 'Sprint Em breve'])
    expect(section.findAll('[data-testid="menu-locked-badge"]')).toHaveLength(3)
  })
})
