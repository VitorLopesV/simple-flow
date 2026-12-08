import { describe, expect, it } from 'vitest'

import { invoicesDetail } from '@/utils/invoicesDetail'

describe('invoicesDetail', () => {
  it('sem fatura no mês, avisa que nenhuma vence', () => {
    expect(invoicesDetail(1000, 0)).toBe('nenhuma fatura vence neste mês')
  })

  it('com saídas, mostra quanto a fatura pesa nelas', () => {
    expect(invoicesDetail(1000, 250)).toContain('25')
    expect(invoicesDetail(1000, 250)).toContain('das saídas do mês')
  })

  it('fatura sem saídas na soma: explica que está incluída', () => {
    expect(invoicesDetail(0, 250)).toBe('incluído nas saídas do mês')
  })
})
