import { formatPercent } from './currencyFormatter'

/**
 * Detalhe do card "Faturas de cartão". `totalInvoices` é um recorte de `totalExpenses` (a
 * fatura já está somada nas saídas), não uma parcela a mais — o detalhe diz o peso dela
 * pra não parecer que soma. Compartilhado entre o Dashboard e o Início.
 */
export function invoicesDetail(totalExpenses: number, totalInvoices: number): string {
  if (!totalInvoices) return 'nenhuma fatura vence neste mês'
  return totalExpenses > 0
    ? `${formatPercent(totalInvoices / totalExpenses)} das saídas do mês`
    : 'incluído nas saídas do mês'
}
