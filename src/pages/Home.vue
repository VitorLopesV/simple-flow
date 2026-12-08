<script setup lang="ts">
import { ArrowDownCircle, ArrowUpCircle, CreditCard } from '@lucide/vue'
import { computed, onMounted } from 'vue'

import BaseButton from '@/components/common/BaseButton.vue'
import BaseSkeleton from '@/components/common/BaseSkeleton.vue'
import IncomeExpenseChart from '@/components/features/IncomeExpenseChart.vue'
import HomeTodayTasks from '@/components/features/HomeTodayTasks.vue'
import PlanningReminder from '@/components/features/PlanningReminder.vue'
import SummaryCard from '@/components/features/SummaryCard.vue'
import SprintScoreboard from '@/components/features/SprintScoreboard.vue'
import WelcomeGreeting from '@/components/features/WelcomeGreeting.vue'
import { useDashboardStore } from '@/stores/dashboardStore'
import { useHomeStore } from '@/stores/homeStore'
import { invoicesDetail } from '@/utils/invoicesDetail'

const store = useHomeStore()
// Mesmo resumo do gráfico (o `IncomeExpenseChart` carrega o store e o recarrega a cada mês).
const dashboardStore = useDashboardStore()

const finances = computed(() => dashboardStore.summary)
const financesLoading = computed(() => dashboardStore.loading && !finances.value)
const invoicesDetailText = computed(() =>
  invoicesDetail(finances.value?.totalExpenses ?? 0, finances.value?.totalInvoices ?? 0),
)

onMounted(() => store.load())

const summary = computed(() => store.summary)
</script>

<template>
  <div class="flex h-full min-h-0 w-full flex-col gap-4">
    <WelcomeGreeting class="mb-2.5 shrink-0" />

    <!-- Domingo (America/Sao_Paulo): convida a planejar o próximo sprint. -->
    <PlanningReminder>
      <template #actions>
        <RouterLink
          :to="{ name: 'sprint' }"
          class="bg-primary text-primary-foreground focus-visible:outline-ring rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-2"
          data-testid="planning-link"
        >
          Planejar a semana
        </RouterLink>
      </template>
    </PlanningReminder>

    <div v-if="store.loading && !summary" class="bg-card border-border rounded-card border p-4" data-testid="home-loading">
      <BaseSkeleton :lines="4" height="h-6" />
    </div>

    <div
      v-else-if="!summary"
      class="bg-card border-border rounded-card flex flex-col items-start gap-3 border p-4"
      data-testid="home-error"
    >
      <p class="text-danger text-sm" role="alert">{{ store.error ?? 'Não foi possível carregar a página inicial.' }}</p>
      <BaseButton size="sm" variant="outline" @click="store.load()">Tentar de novo</BaseButton>
    </div>

    <template v-else>
      <!-- Fim de semana: o sprint "atual" é o que acabou de fechar, então o placar é a foto do resultado. -->
      <section class="flex shrink-0 flex-col gap-2" aria-labelledby="home-progress-title">
        <div>
          <h1 id="home-progress-title" class="text-xl font-semibold tracking-tight sm:text-2xl">Progresso</h1>
          <p class="text-muted-foreground mt-1 text-sm">O que fazer hoje e como está a semana</p>
        </div>
        <SprintScoreboard
          :scoreboard="summary.scoreboard"
          :closed="summary.scoreboard.closed"
          :reward="summary.scoreboard.reward"
        />
      </section>

      <!-- Abaixo de lg os dois cards se empilham e dividem a altura; os corpos rolam por dentro. -->
      <div class="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)]">
        <HomeTodayTasks :tasks="summary.todayTasks" />
        <!-- Valores do mês logo acima do gráfico; o gráfico encolhe para dar espaço aos cards (até 14rem — abaixo disso a coluna rola por dentro, não a página). -->
        <div class="@container flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto">
          <div
            class="grid shrink-0 grid-cols-1 gap-4 @xl:grid-cols-3"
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
            />
            <SummaryCard
              label="Saídas"
              :value="finances?.totalExpenses ?? 0"
              :icon="ArrowDownCircle"
              tone="danger"
              :change="finances?.expenseChange ?? null"
              inverted-change
              :loading="financesLoading"
            />
            <SummaryCard
              label="Faturas de cartão"
              :value="finances?.totalInvoices ?? 0"
              :icon="CreditCard"
              tone="warning"
              :change="null"
              :detail="invoicesDetailText"
              :loading="financesLoading"
            />
          </div>
          <IncomeExpenseChart class="min-h-56! flex-1" />
        </div>
      </div>
    </template>
  </div>
</template>
