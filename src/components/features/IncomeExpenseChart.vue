<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'

import BaseCard from '@/components/common/BaseCard.vue'
import BaseSkeleton from '@/components/common/BaseSkeleton.vue'
import StatisticsChart from '@/components/features/StatisticsChart.vue'
import { useChartPalette } from '@/composables/useChartPalette'
import { useDashboardStore } from '@/stores/dashboardStore'
import { usePeriodStore } from '@/stores/periodStore'

/**
 * Entradas x saídas dos últimos 6 meses. Lê do `dashboardStore` (mesmo resumo da tela
 * Dashboard) e carrega por conta própria, já que a Início não usa esse store em outro lugar.
 */
const dashboardStore = useDashboardStore()
const periodStore = usePeriodStore()
const palette = useChartPalette()

const summary = computed(() => dashboardStore.summary)
const initialLoading = computed(() => dashboardStore.loading && !summary.value)

const labels = computed(() => summary.value?.incomeSeries.map((p) => p.label) ?? [])

/**
 * O gráfico separa as saídas em "sem cartão" e "cartões": a fatura já está somada em
 * `expenseSeries`, então é subtraída para não aparecer duas vezes.
 */
const series = computed(() => {
  const expenses = summary.value?.expenseSeries ?? []
  const invoices = summary.value?.invoiceSeries ?? []
  const monthInvoice = (index: number) => invoices[index]?.value ?? 0

  return [
    { name: 'Entradas', data: summary.value?.incomeSeries.map((p) => p.value) ?? [], color: palette.value.income },
    {
      name: 'Saídas',
      data: expenses.map((p, index) => Math.max(0, p.value - monthInvoice(index))),
      color: palette.value.expense,
    },
    { name: 'Cartões', data: expenses.map((_, index) => monthInvoice(index)), color: palette.value.invoice },
  ]
})

onMounted(() => void dashboardStore.load())
watch(() => periodStore.period, () => void dashboardStore.load(), { deep: true })
</script>

<template>
  <BaseCard fit no-padding data-testid="income-expense-chart">
    <template #header>
      <h2 class="truncate text-base font-semibold">Entradas x Saídas</h2>
      <!-- Em telas baixas some, para o gráfico ganhar altura. -->
      <p class="text-muted-foreground mt-0.5 text-sm short:hidden">Evolução dos últimos 6 meses</p>
    </template>
    <div class="flex min-h-0 flex-1 flex-col overflow-hidden p-5 short:p-3">
      <BaseSkeleton v-if="initialLoading" height="h-full min-h-0" />
      <div v-else class="min-h-0 flex-1">
        <StatisticsChart fill type="bar" :labels="labels" :series="series" :height="240" class="h-full!" />
      </div>
    </div>
  </BaseCard>
</template>
