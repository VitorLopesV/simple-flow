import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '@/stores/authStore'

import WelcomeGreeting from './WelcomeGreeting.vue'

describe('WelcomeGreeting', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('digita a saudação com o nome do usuário e expõe o texto completo no aria-label', async () => {
    const authStore = useAuthStore()
    authStore.user = { id: '1', name: 'Hugo', email: 'hugo@example.com' } as typeof authStore.user

    const wrapper = mount(WelcomeGreeting)
    await vi.runAllTimersAsync()

    const greeting = wrapper.get('[data-testid="greeting"]')
    expect(greeting.attributes('aria-label')).toBe('Olá, seja bem-vindo Hugo')
    expect(greeting.text()).toBe('Olá, seja bem-vindo Hugo')
  })

  it('usa o trecho do e-mail quando a conta não tem nome', async () => {
    const authStore = useAuthStore()
    authStore.user = { id: '1', name: '', email: 'maria.silva@example.com' } as typeof authStore.user

    const wrapper = mount(WelcomeGreeting)
    await vi.runAllTimersAsync()

    expect(wrapper.get('[data-testid="greeting"]').attributes('aria-label')).toBe('Olá, seja bem-vindo Maria')
  })
})
