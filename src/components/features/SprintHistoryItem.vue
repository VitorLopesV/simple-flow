<script setup lang="ts">
import { ChevronRight, Gift, Trophy } from '@lucide/vue'
import { computed } from 'vue'

import BaseBadge from '@/components/common/BaseBadge.vue'
import type { SprintHistoryEntry } from '@/types/sprint'
import { formatDate } from '@/utils/dateFormatter'

const props = defineProps<{ entry: SprintHistoryEntry }>()
defineEmits<{ select: [entry: SprintHistoryEntry] }>()

const period = computed(() => `${formatDate(props.entry.startDate)} a ${formatDate(props.entry.endDate)}`)
const percentage = computed(
  () => `${props.entry.percentage.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%`,
)
</script>

<template>
  <article class="bg-card border-border rounded-card border" :data-testid="`history-${entry.sprintId}`">
    <button
      type="button"
      class="focus-visible:outline-ring hover:bg-success/10 flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-[inherit] p-4 text-left focus-visible:outline-2"
      :data-testid="`history-toggle-${entry.sprintId}`"
      @click="$emit('select', entry)"
    >
      <span class="min-w-48 flex-1">
        <span class="block font-medium whitespace-nowrap">{{ period }}</span>
        <span class="text-muted-foreground flex items-center gap-1.5 text-sm">
          <Gift class="size-3.5 shrink-0" aria-hidden="true" />
          <span v-if="entry.reward" data-testid="history-reward">Recompensa: {{ entry.reward }}</span>
          <span v-else data-testid="history-reward">Sem recompensa</span>
        </span>
      </span>
      <span class="text-sm tabular-nums" data-testid="history-points">
        <span class="font-semibold">{{ entry.done }}</span>
        <span class="text-muted-foreground"> / {{ entry.total }} pts · {{ percentage }}</span>
      </span>
      <!-- O selo vem do campo `bonus`, nunca do percentual arredondado (89,96% mostra 90,0 sem bônus). -->
      <BaseBadge v-if="entry.bonus" tone="success" data-testid="history-bonus">
        <Trophy class="size-3.5" aria-hidden="true" />
        Bônus liberado
      </BaseBadge>
      <BaseBadge v-else data-testid="history-no-bonus">Sem bônus</BaseBadge>
      <BaseBadge v-if="entry.rewardEarned" tone="success" data-testid="history-reward-earned">
        Recompensa conquistada
      </BaseBadge>
      <ChevronRight class="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
      <span class="sr-only">Ver detalhes</span>
    </button>
  </article>
</template>
