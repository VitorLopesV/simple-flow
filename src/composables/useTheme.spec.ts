import { readFileSync } from 'node:fs'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'simpleflow.theme'
const html = document.documentElement
const initScript = readFileSync('public/theme-init.js', 'utf8')

let changeSystem: (isLight: boolean) => void
let windowListeners: [string, EventListener][] = []

interface Scenario {
  saved?: string
  systemIsLight?: boolean
}

/** Prepara o aparelho (storage e `prefers-color-scheme`) antes de o script ou o módulo rodar. */
function setDevice({ saved, systemIsLight = false }: Scenario = {}) {
  if (saved !== undefined) localStorage.setItem(KEY, saved)
  let listener: ((event: { matches: boolean }) => void) | undefined
  window.matchMedia = vi.fn(() => ({
    matches: systemIsLight,
    addEventListener: (_: string, callback: typeof listener) => (listener = callback),
  })) as unknown as typeof window.matchMedia
  changeSystem = (isLight) => listener?.({ matches: isLight })
}

/** `useTheme` é um singleton avaliado na importação: recarrega o módulo a cada cenário. */
async function loadTheme(scenario?: Scenario) {
  setDevice(scenario)
  vi.resetModules()
  const { useTheme } = await import('@/composables/useTheme')
  return useTheme()
}

const themeColor = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content
const originalMatchMedia = window.matchMedia

beforeEach(() => {
  localStorage.clear()
  delete html.dataset.theme
  document.head.innerHTML = '<meta name="theme-color" content="#000000" data-dark="#111111" data-light="#eeeeee" />'
  // Cada importação registra o seu ouvinte de `storage`; guarda para não vazarem entre os testes.
  const add = window.addEventListener.bind(window)
  vi.spyOn(window, 'addEventListener').mockImplementation(((type: string, listener: EventListener) => {
    windowListeners.push([type, listener])
    add(type, listener)
  }) as typeof window.addEventListener)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  windowListeners.forEach(([type, listener]) => window.removeEventListener(type, listener))
  windowListeners = []
  window.matchMedia = originalMatchMedia
  localStorage.clear()
  document.head.innerHTML = ''
  delete html.dataset.theme
})

const CASES = [
  { name: 'sem escolha, com o aparelho claro', saved: undefined, systemIsLight: true, expected: 'dark' },
  { name: 'sem escolha, com o aparelho escuro', saved: undefined, systemIsLight: false, expected: 'dark' },
  { name: 'valor inválido', saved: 'azul', systemIsLight: true, expected: 'dark' },
  { name: 'claro com o aparelho escuro', saved: 'light', systemIsLight: false, expected: 'light' },
  { name: 'escuro com o aparelho claro', saved: 'dark', systemIsLight: true, expected: 'dark' },
  { name: 'sistema com o aparelho claro', saved: 'system', systemIsLight: true, expected: 'light' },
  { name: 'sistema com o aparelho escuro', saved: 'system', systemIsLight: false, expected: 'dark' },
]

describe('tema ao abrir', () => {
  it.each(CASES)('$name: $expected, igual no theme-init.js e no useTheme', async ({ expected, ...scenario }) => {
    setDevice(scenario)
    new Function(initScript)()
    expect(html.dataset.theme).toBe(expected)
    const firstPaintColor = themeColor()

    delete html.dataset.theme
    const { theme } = await loadTheme(scenario)

    expect(theme.value).toBe(expected)
    expect(html.dataset.theme).toBe(expected)
    expect(themeColor()).toBe(firstPaintColor)
    expect(firstPaintColor).toBe(expected === 'light' ? '#eeeeee' : '#111111')
  })

  it('ignora a chave antiga fc:theme', async () => {
    localStorage.setItem('fc:theme', 'light')

    const { theme } = await loadTheme()

    expect(theme.value).toBe('dark')
  })

  it('abrir o app não grava uma escolha que o usuário não fez', async () => {
    await loadTheme({ systemIsLight: true })

    expect(localStorage.getItem(KEY)).toBeNull()
  })
})

describe('setTheme', () => {
  it('aplica na hora, atualiza o theme-color e grava a escolha', async () => {
    const { theme, preference, setTheme } = await loadTheme()

    setTheme('light')

    expect(preference.value).toBe('light')
    expect(theme.value).toBe('light')
    expect(html.dataset.theme).toBe('light')
    expect(themeColor()).toBe('#eeeeee')
    expect(localStorage.getItem(KEY)).toBe('light')
  })

  it('com o storage bloqueado, abre no escuro e ainda troca o tema', async () => {
    const blocked = () => {
      throw new Error('SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, clear: () => undefined })
    const { theme, setTheme } = await loadTheme()
    expect(theme.value).toBe('dark')

    setTheme('light')

    expect(html.dataset.theme).toBe('light')
    vi.unstubAllGlobals()
  })
})

describe('troca de tema do aparelho', () => {
  it('em "Sistema", acompanha sem recarregar', async () => {
    const { theme } = await loadTheme({ saved: 'system' })

    changeSystem(true)
    expect(theme.value).toBe('light')
    expect(html.dataset.theme).toBe('light')

    changeSystem(false)
    expect(html.dataset.theme).toBe('dark')
  })

  it('com tema escolhido, não muda nada', async () => {
    await loadTheme({ saved: 'dark' })

    changeSystem(true)

    expect(html.dataset.theme).toBe('dark')
  })
})

describe('outras abas', () => {
  it('acompanha a escolha feita em outra aba', async () => {
    const { preference } = await loadTheme()

    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'light' }))

    expect(preference.value).toBe('light')
    expect(html.dataset.theme).toBe('light')
  })

  it('ignora mudanças em outras chaves', async () => {
    await loadTheme({ saved: 'light' })

    window.dispatchEvent(new StorageEvent('storage', { key: 'simpleflow.accessToken', newValue: null }))

    expect(html.dataset.theme).toBe('light')
  })
})
