import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Modo real: só o `'true'` explícito liga o mock, então aqui as chamadas vão para o axios.
vi.hoisted(() => {
  vi.stubEnv('VITE_USE_MOCK', 'false')
})

import { creditCardService } from '@/services/creditCardService'
import { ApiError, EditedMonthsError, http } from '@/services/http'

const TRANSACTION_DTO = {
  id: 'tr1',
  cartaoId: 'car_a',
  faturaId: 'fat1',
  descricao: 'Mercado',
  valor: 10,
  data: '2026-08-10',
  categoriaId: 'cat_2',
  tipo: 'LAZER' as const,
  parcelaAtual: 1,
  totalParcelas: 1,
  recorrente: false,
  observacao: null,
  criadoEm: '',
  atualizadoEm: '',
  serieId: null,
  editadoManualmente: true,
}

beforeEach(() => {
  vi.spyOn(http, 'patch')
  vi.spyOn(http, 'post')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('updateTransactionsBatch (backend real)', () => {
  it('envia PATCH /lote com categoriaId/tipo e converte a resposta', async () => {
    vi.mocked(http.patch).mockResolvedValue({ data: [TRANSACTION_DTO] })

    const result = await creditCardService.updateTransactionsBatch('car_a', {
      ids: ['tr1'],
      categoryId: 'cat_2',
      type: 'LAZER',
    })

    expect(http.patch).toHaveBeenCalledWith(
      '/cartoes/car_a/transacoes/lote',
      { ids: ['tr1'], categoriaId: 'cat_2', tipo: 'LAZER' },
      { params: { confirmar: undefined } },
    )
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ id: 'tr1', cardId: 'car_a', categoryId: 'cat_2', type: 'LAZER', manuallyEdited: true })
  })

  it('com confirm envia ?confirmar=true', async () => {
    vi.mocked(http.patch).mockResolvedValue({ data: [] })

    await creditCardService.updateTransactionsBatch('car_a', { ids: ['tr1'], type: 'LAZER' }, { confirm: true })

    expect(http.patch).toHaveBeenCalledWith(expect.any(String), { ids: ['tr1'], tipo: 'LAZER' }, { params: { confirmar: true } })
  })

  it('409 com mesesAfetados vira EditedMonthsError', async () => {
    vi.mocked(http.patch).mockRejectedValue(new ApiError('Meses alterados.', 409, { mesesAfetados: ['2026-10'] }))

    const error = await creditCardService.updateTransactionsBatch('car_a', { ids: ['tr1'], type: 'LAZER' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(EditedMonthsError)
    expect((error as EditedMonthsError).months).toEqual(['2026-10'])
  })

  it('outros erros passam iguais', async () => {
    const failure = new ApiError('Categoria inválida.', 422)
    vi.mocked(http.patch).mockRejectedValue(failure)

    await expect(creditCardService.updateTransactionsBatch('car_a', { ids: ['tr1'], type: 'LAZER' })).rejects.toBe(failure)
  })
})

describe('removeTransactionsBatch (backend real)', () => {
  it('envia POST /lote/remover com os ids', async () => {
    vi.mocked(http.post).mockResolvedValue({ data: undefined })

    await creditCardService.removeTransactionsBatch('car_a', ['tr1', 'tr2'])

    expect(http.post).toHaveBeenCalledWith(
      '/cartoes/car_a/transacoes/lote/remover',
      { ids: ['tr1', 'tr2'] },
      { params: { confirmar: undefined } },
    )
  })

  it('com confirm envia ?confirmar=true', async () => {
    vi.mocked(http.post).mockResolvedValue({ data: undefined })

    await creditCardService.removeTransactionsBatch('car_a', ['tr1'], { confirm: true })

    expect(http.post).toHaveBeenCalledWith(expect.any(String), { ids: ['tr1'] }, { params: { confirmar: true } })
  })

  it('409 com mesesAfetados vira EditedMonthsError', async () => {
    vi.mocked(http.post).mockRejectedValue(new ApiError('Meses alterados.', 409, { mesesAfetados: ['2026-11'] }))

    const error = await creditCardService.removeTransactionsBatch('car_a', ['tr1']).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(EditedMonthsError)
    expect((error as EditedMonthsError).months).toEqual(['2026-11'])
  })
})
