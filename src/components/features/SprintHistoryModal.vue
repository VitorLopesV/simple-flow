<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'

import BaseButton from '@/components/common/BaseButton.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import SprintHistory from '@/components/features/SprintHistory.vue'
import SprintHistoryDetail from '@/components/features/SprintHistoryDetail.vue'
import type { SprintHistoryEntry } from '@/types/sprint'
import { formatDate } from '@/utils/dateFormatter'

const open = defineModel<boolean>('open', { default: false })

/** Sprint aberto no detalhe; `null` mostra a lista. */
const selected = ref<SprintHistoryEntry | null>(null)

/** Fechar e reabrir sempre volta para a lista. */
watch(open, (isOpen) => {
  if (!isOpen) selected.value = null
})

const root = ref<HTMLElement | null>(null)

/** O botão clicado some da tela ao trocar de visão; sem mover o foco, o teclado se perderia no <body>. */
async function select(entry: SprintHistoryEntry): Promise<void> {
  selected.value = entry
  await nextTick()
  root.value?.querySelector<HTMLElement>('[data-testid="history-back"]')?.focus()
}

async function back(): Promise<void> {
  const id = selected.value?.sprintId
  selected.value = null
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-testid="history-toggle-${id}"]`)?.focus()
}

const title = computed(() => (selected.value ? 'Detalhes do sprint' : 'Histórico de sprints'))
const description = computed(() =>
  selected.value
    ? `${formatDate(selected.value.startDate)} a ${formatDate(selected.value.endDate)}`
    : 'Sprints já encerrados, do mais recente ao mais antigo.',
)
</script>

<template>
  <BaseModal v-model:open="open" :title="title" :description="description" width="lg" full-on-mobile>
    <div ref="root">
      <BaseButton v-if="selected" variant="ghost" size="sm" class="mb-3 -ml-2" data-testid="history-back" @click="back">
        <ArrowLeft class="size-4" aria-hidden="true" />
        Voltar
      </BaseButton>
      <SprintHistoryDetail v-if="selected" :entry="selected" />
      <!-- v-show: voltar para a lista mantém a página em que o usuário estava. -->
      <SprintHistory v-show="!selected" @select="select" />
    </div>
  </BaseModal>
</template>
