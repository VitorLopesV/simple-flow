import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'

import SettingsModal from '@/components/features/SettingsModal.vue'
import { pickFolder, supportsFolderAccess } from '@/utils/folderAccess'
import { deleteFolder, readFolder, storeFolder } from '@/utils/folderStorage'

vi.mock('vue-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }))
vi.mock('@/utils/folderAccess', () => ({
  ensureWritePermission: vi.fn(),
  pickFolder: vi.fn(),
  supportsFolderAccess: vi.fn(),
}))
vi.mock('@/utils/folderStorage', () => ({ deleteFolder: vi.fn(), readFolder: vi.fn(), storeFolder: vi.fn() }))

const folder = (name: string) => ({ name }) as FileSystemDirectoryHandle

let wrapper: VueWrapper | undefined

async function openModal({ saved = null as string | null, supported = true } = {}) {
  vi.mocked(supportsFolderAccess).mockReturnValue(supported)
  vi.mocked(readFolder).mockResolvedValue(saved ? folder(saved) : null)
  wrapper = mount(SettingsModal, {
    props: { open: false, 'onUpdate:open': (v: boolean) => wrapper?.setProps({ open: v }) },
    global: { stubs: { teleport: true } },
    attachTo: document.body,
  })
  await wrapper.setProps({ open: true })
  await flushPromises()
  return wrapper
}

const destination = (screen: VueWrapper) => screen.get('[data-testid="export-folder"]').text()
const chooseButton = (screen: VueWrapper) => screen.get('[data-testid="choose-export-folder"]')
const removeButton = (screen: VueWrapper) => screen.find('[data-testid="remove-export-folder"]')

beforeEach(() => {
  vi.resetAllMocks()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

describe('pasta dos arquivos exportados', () => {
  it('sem pasta, informa que o destino é Downloads e só oferece escolher', async () => {
    const screen = await openModal()

    expect(screen.get('[role="dialog"]').text()).toContain('Configurações')
    expect(destination(screen)).toContain('Downloads')
    expect(chooseButton(screen).text()).toBe('Escolher pasta')
    expect(removeButton(screen).exists()).toBe(false)
  })

  it('com pasta, mostra o nome com "Alterar" e "Remover"', async () => {
    const screen = await openModal({ saved: 'Relatórios' })

    expect(destination(screen)).toBe('Relatórios')
    expect(chooseButton(screen).text()).toBe('Alterar')
    expect(removeButton(screen).text()).toBe('Remover')
  })

  it('escolher guarda a pasta, mostra o nome e confirma', async () => {
    const screen = await openModal()
    vi.mocked(pickFolder).mockResolvedValue(folder('Financeiro'))

    await chooseButton(screen).trigger('click')
    await flushPromises()

    expect(storeFolder).toHaveBeenCalledWith('exports', folder('Financeiro'))
    expect(destination(screen)).toBe('Financeiro')
    expect(toast.success).toHaveBeenCalledTimes(1)
  })

  it('desistir do seletor não muda nada nem mostra toast', async () => {
    const screen = await openModal({ saved: 'Relatórios' })
    vi.mocked(pickFolder).mockResolvedValue(null)

    await chooseButton(screen).trigger('click')
    await flushPromises()

    expect(destination(screen)).toBe('Relatórios')
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('clicar duas vezes abre o seletor uma vez só', async () => {
    const screen = await openModal()
    vi.mocked(pickFolder).mockReturnValue(new Promise(() => undefined))

    await chooseButton(screen).trigger('click')
    await chooseButton(screen).trigger('click')

    expect(pickFolder).toHaveBeenCalledTimes(1)
  })

  it('erro ao escolher avisa e mantém a escolha anterior', async () => {
    const screen = await openModal({ saved: 'Relatórios' })
    vi.mocked(pickFolder).mockRejectedValue(new Error('SecurityError'))

    await chooseButton(screen).trigger('click')
    await flushPromises()

    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(destination(screen)).toBe('Relatórios')
  })

  it('remover volta para Downloads e mantém o foco dentro do modal', async () => {
    const screen = await openModal({ saved: 'Relatórios' })

    await removeButton(screen).trigger('click')
    await flushPromises()

    expect(deleteFolder).toHaveBeenCalledWith('exports')
    expect(destination(screen)).toContain('Downloads')
    expect(removeButton(screen).exists()).toBe(false)
    expect(document.activeElement).toBe(chooseButton(screen).element)
  })

  it('erro ao remover avisa e mantém a pasta', async () => {
    const screen = await openModal({ saved: 'Relatórios' })
    vi.mocked(deleteFolder).mockRejectedValue(new Error('bloqueado'))

    await removeButton(screen).trigger('click')
    await flushPromises()

    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(destination(screen)).toBe('Relatórios')
  })
})

describe('navegador sem suporte', () => {
  // A preferência é um singleton: limpa o nome deixado pelos testes anteriores.
  beforeEach(async () => {
    await openModal()
    wrapper?.unmount()
  })

  it('mostra a opção desativada com a explicação ligada ao botão', async () => {
    const screen = await openModal({ supported: false })
    const button = chooseButton(screen)

    expect(button.attributes('aria-disabled')).toBe('true')
    expect(document.getElementById(button.attributes('aria-describedby')!)?.textContent).toContain('Chrome e no Edge')
    expect(destination(screen)).toContain('Downloads')

    await button.trigger('click')
    expect(pickFolder).not.toHaveBeenCalled()
  })

  it('o foco entra no modal mesmo com a opção desativada', async () => {
    const screen = await openModal({ supported: false })

    expect(document.activeElement).toBe(chooseButton(screen).element)
  })
})
