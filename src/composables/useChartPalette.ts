import { computed } from 'vue'

import { useTheme, type Theme } from '@/composables/useTheme'

export interface ChartPalette {
  text: string
  grid: string
  tooltipBackground: string
  tooltipText: string
  tooltipBorder: string
  sliceBorder: string
  income: string
  expense: string
  invoice: string
  /** Série sem cor própria (as fatias usam a cor da categoria ou do tipo). */
  neutral: string
}

/**
 * O Chart.js desenha em canvas e não enxerga as CSS vars, então as cores dos gráficos ficam
 * aqui, por tema. No claro as séries são mais escuras, para manter 3:1 sobre o card branco.
 */
const PALETTES: Record<Theme, ChartPalette> = {
  dark: {
    text: '#cbd5e1',
    grid: 'rgba(148, 163, 184, 0.16)',
    tooltipBackground: '#1e293b',
    tooltipText: '#f1f5f9',
    tooltipBorder: 'rgba(148, 163, 184, 0.35)',
    sliceBorder: '#1e293b',
    income: '#10b981',
    expense: '#f43f5e',
    invoice: '#f59e0b',
    neutral: '#94a3b8',
  },
  light: {
    text: '#475569',
    grid: 'rgba(100, 116, 139, 0.18)',
    tooltipBackground: '#ffffff',
    tooltipText: '#0f172a',
    tooltipBorder: 'rgba(100, 116, 139, 0.35)',
    sliceBorder: '#ffffff',
    income: '#059669',
    expense: '#e11d48',
    invoice: '#d97706',
    neutral: '#64748b',
  },
}

/** Cores dos gráficos no tema atual; use dentro de `computed` para o gráfico mudar sem recarregar. */
export function useChartPalette() {
  const { theme } = useTheme()
  return computed(() => PALETTES[theme.value])
}
