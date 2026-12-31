<script setup lang="ts">
import { X } from '@lucide/vue'

import BaseButton from '@/components/common/BaseButton.vue'

/**
 * Barra de ações em lote exibida acima das listas com seleção por clique na linha.
 * Compartilhada entre Saídas e Cartões: as ações específicas de cada tela entram no slot
 * padrão; "Selecionar todas" e "Limpar" ficam aqui para os dois painéis não divergirem.
 */
withDefaults(
  defineProps<{
    count: number
    /** Desabilita "Selecionar todas" e "Limpar" enquanto uma ação em lote roda. */
    disabled?: boolean
    selectAllLabel?: string
  }>(),
  {
    disabled: false,
    selectAllLabel: 'Selecionar todas',
  },
)

defineEmits<{
  selectAll: []
  clear: []
}>()
</script>

<template>
  <div
    class="border-border bg-muted/30 flex shrink-0 flex-wrap items-center gap-2 border-b px-5 py-3"
    role="region"
    aria-label="Ações em lote"
    data-testid="batch-bar"
  >
    <p class="text-sm font-medium" aria-live="polite">{{ count }} selecionada(s)</p>
    <div class="ml-auto flex flex-wrap gap-2">
      <slot />
      <BaseButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        :aria-label="selectAllLabel"
        data-testid="batch-select-all"
        @click="$emit('selectAll')"
      >
        Selecionar todas
      </BaseButton>
      <BaseButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        aria-label="Limpar seleção"
        data-testid="batch-clear"
        @click="$emit('clear')"
      >
        <X class="size-4" aria-hidden="true" />
        Limpar
      </BaseButton>
    </div>
  </div>
</template>
