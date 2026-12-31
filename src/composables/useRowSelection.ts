import type { Ref } from 'vue'

/** Destaque da linha/card selecionado — o mesmo em Saídas e Cartões. */
const SELECTED_ROW_CLASS = 'bg-success/20 outline-success outline-2 -outline-offset-2'

/**
 * Seleção múltipla por clique na linha (sem checkbox), compartilhada entre Saídas e Cartões.
 * Devolve os atributos que a linha/card precisa para ser focável, anunciar o estado
 * (`aria-selected`) e alternar por clique ou Enter/Espaço.
 */
export function useRowSelection<T extends { id: string }>(
  selectedIds: Ref<string[]>,
  isSelectable: (item: T) => boolean = () => true,
) {
  function isSelected(item: T): boolean {
    return selectedIds.value.includes(item.id)
  }

  function toggle(item: T): void {
    if (!isSelectable(item)) return
    selectedIds.value = isSelected(item)
      ? selectedIds.value.filter((id) => id !== item.id)
      : [...selectedIds.value, item.id]
  }

  /** Clicar num botão, link ou input da linha (situação, editar, excluir) não alterna a seleção. */
  function onClick(event: MouseEvent, item: T): void {
    if ((event.target as HTMLElement).closest('button, a, input')) return
    toggle(item)
  }

  /** Teclado: Enter/Espaço na própria linha (não nos botões internos) alterna a seleção. */
  function onKeydown(event: KeyboardEvent, item: T): void {
    if (event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    toggle(item)
  }

  /** Atributos de seleção da linha/card: foco por teclado, estado e clique. */
  function rowAttrs(item: T) {
    if (!isSelectable(item)) return {}
    return {
      tabindex: 0,
      'aria-selected': isSelected(item),
      onClick: (event: MouseEvent) => onClick(event, item),
      onKeydown: (event: KeyboardEvent) => onKeydown(event, item),
    }
  }

  function rowClass(item: T): string {
    return [
      isSelectable(item) ? 'cursor-pointer focus-visible:outline-ring' : '',
      isSelected(item) ? SELECTED_ROW_CLASS : '',
    ].join(' ')
  }

  return { isSelected, toggle, rowAttrs, rowClass }
}
