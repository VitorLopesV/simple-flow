import { describe, expect, it } from 'vitest'

import { userDisplayName } from './userName'

describe('userDisplayName', () => {
  it('usa o nome do cadastro, sem espaços sobrando', () => {
    expect(userDisplayName({ name: ' Ana Souza ', email: 'ana@exemplo.com' })).toBe('Ana Souza')
  })

  it('sem nome, usa o começo do e-mail capitalizado, nunca o endereço', () => {
    expect(userDisplayName({ name: null, email: 'maria.silva@exemplo.com' })).toBe('Maria')
    expect(userDisplayName({ name: '  ', email: 'joao10@exemplo.com' })).toBe('Joao')
  })

  it('sem usuário, devolve vazio', () => {
    expect(userDisplayName(null)).toBe('')
  })
})
