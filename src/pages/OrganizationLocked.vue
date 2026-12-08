<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import BaseButton from '@/components/common/BaseButton.vue'
import BaseComingSoon from '@/components/common/BaseComingSoon.vue'
import PageLayout from '@/components/layouts/PageLayout.vue'

/** Tela única das rotas do módulo Organização enquanto ele está bloqueado (ver `utils/features.ts`). */
const route = useRoute()

const FEATURES: Record<string, { title: string; description: string }> = {
  tasks: {
    title: 'Tarefas',
    description: 'Organize suas tarefas por área, com prazo, prioridade e estimativa de tempo.',
  },
  routine: {
    title: 'Rotina',
    description: 'Monte os hábitos que se repetem e acompanhe o que foi feito a cada dia.',
  },
  sprint: {
    title: 'Sprint',
    description: 'Planeje a semana em colunas, de segunda a sexta, e ganhe pontos ao concluir.',
  },
}

const feature = computed(() => FEATURES[String(route.name)] ?? FEATURES.tasks!)
</script>

<template>
  <PageLayout :title="feature.title" description="Módulo Organização">
    <BaseComingSoon
      class="min-h-0 flex-1"
      :title="`${feature.title} está em obras`"
      :description="`${feature.description} Estamos finalizando os últimos detalhes para o lançamento.`"
    >
      <template #actions>
        <RouterLink :to="{ name: 'dashboard' }" tabindex="-1">
          <BaseButton variant="outline">Ir para as Finanças</BaseButton>
        </RouterLink>
      </template>
    </BaseComingSoon>
  </PageLayout>
</template>
