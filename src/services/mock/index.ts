/**
 * Ponto de entrada da camada de mock.
 *
 * O `db` (que carrega o @faker-js/faker) é importado dinamicamente: em produção,
 * com `VITE_USE_MOCK=false`, o chunk simplesmente nunca é baixado, e o bundle
 * inicial não paga pelo custo do gerador de dados.
 */
type Db = typeof import('./db')

let cache: Promise<Db> | null = null

export function mockDb(): Promise<Db> {
  cache ??= import('./db').then(async (db) => {
    // Dados de demonstração da Organização; os testes partem de uma conta vazia.
    if (import.meta.env.MODE !== 'test') (await import('./seedOrganization')).seedOrganization(db)
    return db
  })
  return cache
}

export { delay, matchesSearch, normalize, paginate } from './utils'
