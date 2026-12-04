<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import BaseButton from '@/components/common/BaseButton.vue'
import BaseSkeleton from '@/components/common/BaseSkeleton.vue'
import CompleteConfirmDialog from '@/components/features/CompleteConfirmDialog.vue'
import HomeFinances from '@/components/features/HomeFinances.vue'
import HomeMission from '@/components/features/HomeMission.vue'
import HomeTodayTasks from '@/components/features/HomeTodayTasks.vue'
import HomeWeekBills from '@/components/features/HomeWeekBills.vue'
import PlanningReminder from '@/components/features/PlanningReminder.vue'
import SprintScoreboard from '@/components/features/SprintScoreboard.vue'
import WelcomeGreeting from '@/components/features/WelcomeGreeting.vue'
import { notify } from '@/composables/useNotify'
import { useHomeStore } from '@/stores/homeStore'
import { useNotificationStore } from '@/stores/notificationStore'
import type { HomeOccurrence, HomeTask } from '@/types/home'
import { fullPoints, latePoints } from '@/utils/taskCompletion'

const store = useHomeStore()
const notificationStore = useNotificationStore()

const completeOpen = ref(false)
const taskToComplete = ref<HomeTask | null>(null)
const occurrenceToComplete = ref<HomeOccurrence | null>(null)

onMounted(() => store.load())

// Sem resumo na tela o erro aparece no próprio lugar do conteúdo; com resumo (falha ao concluir), vira toast.
watch(
  () => store.error,
  (error) => error && store.summary && notify.error(error),
)

const summary = computed(() => store.summary)

function askCompleteTask(task: HomeTask): void {
  taskToComplete.value = task
  occurrenceToComplete.value = null
  completeOpen.value = true
}

function askCompleteOccurrence(occurrence: HomeOccurrence): void {
  occurrenceToComplete.value = occurrence
  taskToComplete.value = null
  completeOpen.value = true
}

/** Concluir é definitivo: só acontece depois da confirmação, a mesma do Sprint (F#144). */
async function confirmComplete(): Promise<void> {
  const task = taskToComplete.value
  const occurrence = occurrenceToComplete.value
  if (task) {
    if (!(await store.completeTask(task.id))) return
    notify.success('Tarefa concluída', task.title)
  } else if (occurrence?.id) {
    if (!(await store.completeOccurrence(occurrence.id))) return
    notify.success('Rotina concluída', occurrence.name)
  } else {
    return
  }
  completeOpen.value = false
  taskToComplete.value = null
  occurrenceToComplete.value = null
  // Concluir pode apagar um alerta (tarefa atrasada, rotina incompleta): atualiza o sino.
  void notificationStore.load()
}
</script>

<template>
  <div class="flex h-full min-h-0 w-full flex-col gap-4">
    <WelcomeGreeting class="shrink-0" />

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

      <!-- Abaixo de lg as colunas somem (`contents`) e os 4 cards dividem a altura; os corpos rolam por dentro. -->
      <div class="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)]">
        <div class="contents min-w-0 lg:flex lg:min-h-0 lg:flex-col lg:gap-4">
          <HomeMission
            :today="summary.today"
            :completed="summary.mission.completed"
            :total="summary.mission.total"
            :occurrences="summary.mission.occurrences"
            :reminders="summary.reminders"
            :weekend="summary.weekend"
            :busy="store.saving"
            @complete="askCompleteOccurrence"
          />
          <HomeTodayTasks :tasks="summary.todayTasks" :busy="store.saving" @complete="askCompleteTask" />
        </div>
        <div class="contents min-w-0 lg:flex lg:min-h-0 lg:flex-col lg:gap-4">
          <HomeWeekBills
            :bills="summary.weekBills.bills"
            :total="summary.weekBills.total"
            :count="summary.weekBills.count"
          />
          <HomeFinances :finances="summary.finances" />
        </div>
      </div>
    </template>

    <CompleteConfirmDialog
      v-model:open="completeOpen"
      :kind="occurrenceToComplete ? 'routine' : 'task'"
      :name="taskToComplete?.title ?? occurrenceToComplete?.name ?? ''"
      :overdue="taskToComplete ? taskToComplete.overdue && taskToComplete.inSprint : false"
      :points="taskToComplete ? fullPoints(taskToComplete) : null"
      :reduced-points="taskToComplete ? latePoints(taskToComplete) : null"
      :loading="store.saving"
      @confirm="confirmComplete"
    />
  </div>
</template>
