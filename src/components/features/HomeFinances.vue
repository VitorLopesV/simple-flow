<script setup lang="ts">
import { ArrowDownCircle, ArrowUpCircle, CreditCard } from '@lucide/vue'
import { computed } from 'vue'

import IncomeExpenseChart from '@/components/features/IncomeExpenseChart.vue'
import SummaryCard from '@/components/features/SummaryCard.vue'
import { useDashboardStore } from '@/stores/dashboardStore'
import { invoicesDetail } from '@/utils/invoicesDetail'

/**
 * Valores do mês logo acima do gráfico. A coluna não rola: os cards são compactos e o gráfico
 * ocupa o que sobra da altura, encolhendo em telas baixas (notebook).
 */
// Mesmo resumo do gráfico (o `IncomeExpenseChart` carrega o store e o recarrega a cada mês).
const dashboardStore = useDashboardStore()

const finances = computed(() => dashboardStore.summary)
const financesLoading = computed(() => dashboardStore.loading && !finances.value)
const invoicesDetailText = computed(() =>
  invoicesDetail(finances.value?.totalExpenses ?? 0, finances.value?.totalInvoices ?? 0),
)
</script>

<template>
  <div class="@container flex min-h-0 min-w-0 flex-col gap-4 overflow-hidden">
    <div
      class="grid shrink-0 grid-cols-1 gap-4 @min-[420px]:grid-cols-3"
      data-testid="home-finance-cards"
      role="group"
      aria-label="Valores do mês"
    >
      <SummaryCard
        label="Entradas"
        :value="finances?.totalIncome ?? 0"
        :icon="ArrowUpCircle"
        tone="success"
        :change="finances?.incomeChange ?? null"
        :loading="financesLoading"
        compact
      />
      <SummaryCard
        label="Saídas"
        :value="finances?.totalExpenses ?? 0"
        :icon="ArrowDownCircle"
        tone="danger"
        :change="finances?.expenseChange ?? null"
        inverted-change
        :loading="financesLoading"
        compact
      />
      <SummaryCard
        label="Faturas de cartão"
        :value="finances?.totalInvoices ?? 0"
        :icon="CreditCard"
        tone="warning"
        :change="null"
        :detail="invoicesDetailText"
        :loading="financesLoading"
        compact
      />
    </div>
    <IncomeExpenseChart class="min-h-0 flex-1" />
  </div>
</template>
