import { computed, readonly, ref } from 'vue'

/** O que o usuário escolheu; `system` acompanha o aparelho. */
export type ThemePreference = 'light' | 'dark' | 'system'
/** O tema que está na tela. */
export type Theme = 'light' | 'dark'

/** Não use a antiga `fc:theme`: ela pode guardar "claro" de antes de o tema claro ser removido. */
const STORAGE_KEY = 'simpleflow.theme'

/** Sem escolha salva (ou com valor inválido) vale o escuro, e não o tema do aparelho. */
function parsePreference(value: string | null): ThemePreference {
  return value === 'light' || value === 'system' ? value : 'dark'
}

function readPreference(): ThemePreference {
  try {
    return parsePreference(localStorage.getItem(STORAGE_KEY))
  } catch {
    return 'dark'
  }
}

const systemLight = window.matchMedia('(prefers-color-scheme: light)')

// Estado singleton: o tema é global, não por componente.
const preference = ref<ThemePreference>(readPreference())
const systemIsLight = ref(systemLight.matches)
const theme = computed<Theme>(() => {
  if (preference.value === 'system') return systemIsLight.value ? 'light' : 'dark'
  return preference.value
})

/** Mesma aplicação do `public/theme-init.js`, que cuida da primeira pintura: mudou aqui, mude lá. */
function apply(): void {
  document.documentElement.dataset.theme = theme.value
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  const color = meta?.dataset[theme.value]
  if (meta && color) meta.content = color
}

function setTheme(value: ThemePreference): void {
  preference.value = value
  apply()
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // Storage bloqueado: a escolha vale só até recarregar.
  }
}

systemLight.addEventListener('change', (event) => {
  systemIsLight.value = event.matches
  apply()
})

// A escolha vale para o aparelho: as outras abas abertas acompanham (`key` nula = storage limpo).
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return
  preference.value = parsePreference(event.newValue)
  apply()
})

apply()

export function useTheme() {
  return { preference: readonly(preference), theme, setTheme }
}
