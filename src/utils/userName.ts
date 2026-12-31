import type { User } from '@/types/auth'

/**
 * Nome do cadastro; se não houver (login em modo mock ou conta antiga), usa o trecho do
 * e-mail antes do `@`, capitalizado — o endereço completo nunca aparece no lugar do nome.
 */
export function userDisplayName(user: Pick<User, 'name' | 'email'> | null | undefined): string {
  const name = user?.name?.trim()
  if (name) return name

  const local = user?.email?.split('@')[0]?.split(/[._\-+\d]/)[0] ?? ''
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : ''
}
