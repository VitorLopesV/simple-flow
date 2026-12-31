import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ProfileModal from '@/components/features/ProfileModal.vue'
import SettingsModal from '@/components/features/SettingsModal.vue'
import UserMenu from '@/components/features/UserMenu.vue'
import { useAuthStore } from '@/stores/authStore'

const push = vi.fn()

vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('vue-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }))

let wrapper: VueWrapper | undefined

function mountComponent(user: Record<string, unknown> = {}) {
  localStorage.clear()
  setActivePinia(createPinia())
  useAuthStore().setSession({
    user: { id: 'u1', email: 'ana@exemplo.com', name: 'Ana', ...user },
    accessToken: 'a',
    refreshToken: 'r',
    expiresIn: 3600,
  })

  wrapper = mount(UserMenu, { global: { stubs: { ProfileModal: true, SettingsModal: true } }, attachTo: document.body })
  return wrapper
}

const trigger = (screen: VueWrapper) => screen.get('button[aria-haspopup="menu"]')
const item = (screen: VueWrapper, text: string) =>
  screen.findAll('[role="menuitem"]').find((b) => b.text().includes(text))
const profileOpen = (screen: VueWrapper) => screen.findComponent(ProfileModal).props('open')
const settingsOpen = (screen: VueWrapper) => screen.findComponent(SettingsModal).props('open')

beforeEach(() => vi.clearAllMocks())

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

describe('menu do usuário', () => {
  it('começa fechado e o perfil não abre direto ao clicar no ícone', async () => {
    const screen = mountComponent()

    expect(screen.find('[role="menu"]').exists()).toBe(false)

    await trigger(screen).trigger('click')

    expect(screen.find('[role="menu"]').exists()).toBe(true)
    expect(trigger(screen).attributes('aria-expanded')).toBe('true')
    expect(profileOpen(screen)).toBe(false)
  })

  it('mostra só as opções "Meu perfil" e "Configurações", sem o e-mail', async () => {
    const screen = mountComponent()

    await trigger(screen).trigger('click')

    expect(screen.findAll('[role="menuitem"]').map((b) => b.text())).toEqual(['Meu perfil', 'Configurações'])
    expect(screen.text()).not.toContain('ana@exemplo.com')
  })

  it('mostra a foto do usuário no ícone quando existe', async () => {
    const screen = mountComponent({ photoUrl: 'data:image/jpeg;base64,FOTO' })

    expect(trigger(screen).get('img').attributes('src')).toBe('data:image/jpeg;base64,FOTO')
  })

  it('mostra o nome no botão e no rótulo acessível', () => {
    const screen = mountComponent()

    expect(screen.get('[data-testid="user-menu-name"]').text()).toBe('Ana')
    expect(trigger(screen).attributes('aria-label')).toBe('Menu de usuário: Ana')
  })

  it('sem nome cadastrado, usa o começo do e-mail, nunca o endereço', () => {
    const screen = mountComponent({ name: '' })

    expect(screen.get('[data-testid="user-menu-name"]').text()).toBe('Ana')
  })

  it('abre para cima, para não sair da tela no rodapé da barra lateral', async () => {
    const screen = mountComponent()

    await trigger(screen).trigger('click')

    expect(screen.get('[role="menu"]').classes()).toContain('bottom-full')
  })

  it('clicar de novo no ícone fecha o menu', async () => {
    const screen = mountComponent()

    await trigger(screen).trigger('click')
    await trigger(screen).trigger('click')

    expect(screen.find('[role="menu"]').exists()).toBe(false)
  })

  it('fecha ao clicar fora e com Esc', async () => {
    const screen = mountComponent()

    await trigger(screen).trigger('click')
    await screen.get('[role="menu"]').trigger('mousedown')
    expect(screen.find('[role="menu"]').exists()).toBe(true)

    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await screen.vm.$nextTick()
    expect(screen.find('[role="menu"]').exists()).toBe(false)

    await trigger(screen).trigger('click')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await screen.vm.$nextTick()
    expect(screen.find('[role="menu"]').exists()).toBe(false)
  })

  it('fecha quando o foco sai do menu (ex.: Shift+Tab até os itens da barra)', async () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const screen = mountComponent()

    await trigger(screen).trigger('click')
    await trigger(screen).trigger('focusout', { relatedTarget: item(screen, 'Meu perfil')!.element })
    expect(screen.find('[role="menu"]').exists()).toBe(true)

    await trigger(screen).trigger('focusout', { relatedTarget: outside })
    expect(screen.find('[role="menu"]').exists()).toBe(false)
  })
})

describe('ações do menu', () => {
  it('o botão ao lado do nome sai da conta direto, sem abrir o menu', async () => {
    const screen = mountComponent()
    const button = screen.get('[data-testid="logout-button"]')
    expect(button.attributes('aria-label')).toBe('Sair da conta')

    await button.trigger('click')
    await flushPromises()

    expect(useAuthStore().isAuthenticated).toBe(false)
    expect(push).toHaveBeenCalledWith({ name: 'login' })
  })

  it('"Meu perfil" fecha o menu e abre o modal de perfil', async () => {
    const screen = mountComponent()
    await trigger(screen).trigger('click')

    await item(screen, 'Meu perfil')!.trigger('click')

    expect(screen.find('[role="menu"]').exists()).toBe(false)
    expect(profileOpen(screen)).toBe(true)
  })

  it('"Configurações" fecha o menu e abre o modal de configurações', async () => {
    const screen = mountComponent()
    await trigger(screen).trigger('click')

    await item(screen, 'Configurações')!.trigger('click')

    expect(screen.find('[role="menu"]').exists()).toBe(false)
    expect(settingsOpen(screen)).toBe(true)
    expect(profileOpen(screen)).toBe(false)
  })

  it('ao abrir um modal, o foco volta para o botão do menu, de onde o modal o recupera ao fechar', async () => {
    const screen = mountComponent()
    await trigger(screen).trigger('click')
    ;(item(screen, 'Configurações')!.element as HTMLElement).focus()

    await item(screen, 'Configurações')!.trigger('click')

    expect(document.activeElement).toBe(trigger(screen).element)
  })
})
