/*
 * Aplica o tema salvo antes da primeira pintura, para a página não piscar no tema errado.
 * É um arquivo próprio porque a CSP (`script-src 'self'`) bloqueia script inline, e fica em
 * `public/` porque precisa rodar antes do bundle. A regra é a mesma de `useTheme.ts`:
 * mudou lá, mude aqui (o `useTheme.spec.ts` confere os dois).
 */
;(() => {
  let saved = null
  try {
    saved = localStorage.getItem('simpleflow.theme')
  } catch {
    // Storage bloqueado: segue no escuro, o padrão.
  }
  const systemIsLight = window.matchMedia('(prefers-color-scheme: light)').matches
  const theme = saved === 'light' || (saved === 'system' && systemIsLight) ? 'light' : 'dark'

  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.content = meta.dataset[theme]
})()
