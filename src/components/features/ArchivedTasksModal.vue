<script setup lang="ts">
import { Archive, ArchiveRestore, Layers } from '@lucide/vue'
import { nextTick, ref, watch } from 'vue'

import BaseBadge from '@/components/common/BaseBadge.vue'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import BaseSkeleton from '@/components/common/BaseSkeleton.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import type { Area } from '@/types/area'
import type { Task } from '@/types/task'
import { formatDate } from '@/utils/dateFormatter'

const props = defineProps<{
  /** Tarefas arquivadas, já ordenadas da arquivada há menos tempo para a mais antiga. */
  tasks: Task[]
  areas: Area[]
  /** Nome da Super task por id, para as tarefas que pertencem a uma. */
  superTaskNames: Record<string, string>
  loading: boolean
  /** `false` até a primeira resposta: separa "carregando" de "vazio". */
  loaded: boolean
  error: string | null
  /** Desarquivando: desabilita as ações para não disparar duas vezes. */
  busy?: boolean
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ unarchive: [task: Task]; retry: [] }>()

const root = ref<HTMLElement | null>(null)

/**
 * O BaseModal foca o primeiro botão ao abrir, mas a lista ainda está carregando e não há nenhum;
 * e ao desarquivar o botão clicado some. Em ambos os casos o foco ficaria fora do modal (ou no
 * <body>), e o teclado se perderia: quando a carga termina, leva o foco para dentro.
 */
watch(
  () => props.loading,
  async (isLoading) => {
    if (isLoading || !open.value) return
    await nextTick()
    const dialog = root.value?.closest<HTMLElement>('[role="dialog"]')
    if (!dialog || dialog.contains(document.activeElement)) return
    ;(dialog.querySelector<HTMLElement>('button:not([data-close])') ?? dialog.querySelector<HTMLElement>('[data-close]'))?.focus()
  },
)

function areaOf(task: Task): Area | undefined {
  return props.areas.find((area) => area.id === task.areaId)
}

function archivedOn(task: Task): string | null {
  return task.archivedAt ? formatDate(task.archivedAt.slice(0, 10)) : null
}
</script>

<template>
  <BaseModal
    v-model:open="open"
    title="Tarefas arquivadas"
    description="Desarquive para a tarefa voltar à área dela."
    width="lg"
  >
    <!-- relative: contém textos sr-only (absolute) dentro do modal que rola. -->
    <div ref="root" class="relative" :aria-busy="loading">
      <BaseSkeleton v-if="!loaded && !error" :lines="3" height="h-6" />

      <div
        v-else-if="error && !tasks.length"
        class="flex flex-wrap items-center gap-3 text-sm"
        role="alert"
        data-testid="archived-error"
      >
        <p class="min-w-0 flex-1">{{ error }}</p>
        <BaseButton size="sm" variant="outline" @click="emit('retry')">Tentar novamente</BaseButton>
      </div>

      <EmptyState
        v-else-if="!tasks.length"
        title="Nenhuma tarefa arquivada."
        compact
        data-testid="archived-empty"
      >
        <template #icon><Archive class="size-6" aria-hidden="true" /></template>
      </EmptyState>

      <ul v-else class="flex flex-col gap-2" :class="loading && 'opacity-60'" aria-label="Tarefas arquivadas">
        <li
          v-for="task in tasks"
          :key="task.id"
          class="bg-muted/40 flex flex-col gap-2 rounded-lg px-3 py-2 sm:flex-row sm:items-center"
          :data-testid="`archived-${task.id}`"
        >
          <div class="min-w-0 flex-1">
            <p class="font-medium break-words">{{ task.title }}</p>
            <div class="mt-1 flex flex-wrap items-center gap-1.5">
              <span v-if="areaOf(task)" class="flex items-center gap-1.5 text-xs" data-testid="archived-area">
                <span
                  class="size-2.5 shrink-0 rounded-full"
                  :style="{ backgroundColor: areaOf(task)!.color }"
                  aria-hidden="true"
                />
                {{ areaOf(task)!.name }}
              </span>
              <BaseBadge v-if="task.superTaskId && superTaskNames[task.superTaskId]" data-testid="archived-super-task">
                <Layers class="size-3" aria-hidden="true" />
                {{ superTaskNames[task.superTaskId] }}
              </BaseBadge>
              <span v-if="archivedOn(task)" class="text-muted-foreground text-xs">
                Arquivada em {{ archivedOn(task) }}
              </span>
            </div>
          </div>
          <BaseButton
            variant="outline"
            size="sm"
            :disabled="busy"
            :aria-label="`Desarquivar ${task.title}`"
            data-testid="unarchive-task"
            @click="emit('unarchive', task)"
          >
            <ArchiveRestore class="size-4" aria-hidden="true" />
            Desarquivar
          </BaseButton>
        </li>
      </ul>
    </div>
  </BaseModal>
</template>
