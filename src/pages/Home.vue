<script setup lang="ts">
import { Lock } from '@lucide/vue'
import { computed, onMounted } from 'vue'

import BaseButton from '@/components/common/BaseButton.vue'
import BaseSkeleton from '@/components/common/BaseSkeleton.vue'
import HomeFinances from '@/components/features/HomeFinances.vue'
import HomeTodayTasks from '@/components/features/HomeTodayTasks.vue'
import PlanningReminder from '@/components/features/PlanningReminder.vue'
import SprintScoreboard from '@/components/features/SprintScoreboard.vue'
import WelcomeGreeting from '@/components/features/WelcomeGreeting.vue'
import { useHomeStore } from '@/stores/homeStore'
import type { HomeTask } from '@/types/home'
import { ORGANIZATION_LOCKED } from '@/utils/features'

const store = useHomeStore()

/** Tarefas de exemplo só para o bloco bloqueado ter a mesma aparência de antes; nada disso vem da API. */
const PREVIEW_TASKS: HomeTask[] = [
  { id: 'preview-1', title: 'Revisar a agenda da semana', areaId: 'preview', day: '', time: '08:00', estimateMinutes: 30, difficulty: 'MEDIA', priority: 'ALTA', inSprint: true, done: true, completedAt: null, overdue: false },
  { id: 'preview-2', title: 'Estudar um tema novo', areaId: 'preview', day: '', time: '10:00', estimateMinutes: 60, difficulty: 'MEDIA', priority: 'MEDIA', inSprint: true, done: false, completedAt: null, overdue: false },
  { id: 'preview-3', title: 'Organizar documentos', areaId: 'preview', day: '', time: null, estimateMinutes: 30, difficulty: 'MEDIA', priority: 'BAIXA', inSprint: false, done: false, completedAt: null, overdue: false },
]

// Com o módulo Organização bloqueado não há o que buscar: tarefas, rotina e sprint ficam de fora.
onMounted(() => {
  if (!ORGANIZATION_LOCKED) void store.load()
})

const summary = computed(() => store.summary)
</script>

<template>
  <div class="flex h-full min-h-0 w-full flex-col gap-4">
    <WelcomeGreeting class="mb-2.5 shrink-0 short:mb-0" />

    <!-- Organização bloqueada: progresso e tarefas aparecem cinza e inertes (sem clique nem foco); as finanças seguem livres. -->
    <template v-if="ORGANIZATION_LOCKED">
      <h1 class="sr-only">Início</h1>
      <section
        class="flex shrink-0 flex-col gap-2"
        aria-labelledby="home-progress-title"
        aria-disabled="true"
        data-testid="home-organization-locked"
      >
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div>
            <h2 id="home-progress-title" class="text-muted-foreground text-xl font-semibold tracking-tight sm:text-2xl">Progresso</h2>
            <p class="text-muted-foreground mt-1 text-sm short:hidden">O que fazer hoje e como está a semana</p>
          </div>
          <span
            class="bg-warning-soft text-warning flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase"
          >
            <Lock class="size-3.5" aria-hidden="true" />
            Em breve
          </span>
        </div>
        <div class="pointer-events-none opacity-40 grayscale select-none" inert>
          <SprintScoreboard :scoreboard="{ total: 0, done: 0, percentage: 0, bonus: false }" reward="Em breve" />
        </div>
      </section>

      <div class="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[minmax(0,1fr)]">
        <div class="relative flex min-h-0 flex-col lg:h-full" aria-disabled="true">
          <div class="pointer-events-none flex min-h-0 flex-1 flex-col opacity-40 grayscale select-none" inert>
            <HomeTodayTasks :tasks="PREVIEW_TASKS" class="h-full" />
          </div>
          <!-- Fora do bloco cinza para manter o amarelo de aviso. -->
          <span
            class="bg-warning-soft text-warning absolute top-3 right-4 flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase"
          >
            <Lock class="size-3.5" aria-hidden="true" />
            Em breve
          </span>
        </div>
        <HomeFinances />
      </div>
    </template>

    <template v-else>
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
        <div class="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[minmax(0,1fr)]">
          <HomeTodayTasks :tasks="summary.todayTasks" />
          <HomeFinances />
        </div>
      </template>
    </template>
  </div>
</template>
