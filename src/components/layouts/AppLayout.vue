<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Toaster } from 'vue-sonner'

import { useTheme } from '@/composables/useTheme'
import { useCategoryStore } from '@/stores/categoryStore'
import { usePeriodStore } from '@/stores/periodStore'
import { fromReferenceMonth } from '@/utils/dateFormatter'
import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'

const route = useRoute()
const categoryStore = useCategoryStore()
const periodStore = usePeriodStore()
const { theme } = useTheme()

const menuOpen = ref(false)

/** Competência pedida na URL (`?competencia=YYYY-MM`), já limitada ao intervalo navegável. */
function applyQueryPeriod(): void {
  const requested = route.query.competencia
  if (typeof requested === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested)) {
    periodStore.set(fromReferenceMonth(requested))
  }
}

// As categorias alimentam filtros e formulários de todas as páginas; os limites de
// navegação valem para o seletor de mês de todas elas.
onMounted(async () => {
  void categoryStore.load()
  applyQueryPeriod()
  await periodStore.loadLimits()
})

watch(() => route.query.competencia, applyQueryPeriod)

// Fecha o menu mobile ao navegar.
watch(() => route.fullPath, () => (menuOpen.value = false))
</script>

<template>
  <div class="relative h-dvh overflow-hidden">
    <a
      href="#main-content"
      class="bg-primary text-primary-foreground sr-only z-50 rounded-lg px-4 py-2 focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
    >
      Pular para o conteúdo
    </a>

    <AppSidebar :open="menuOpen" @close="menuOpen = false" />

    <div
      class="flex h-full min-w-0 flex-col lg:pl-(--sidebar-width)"
    >
      <AppHeader @open-menu="menuOpen = true" />

      <main
        id="main-content"
        class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-4 pt-4 pb-4 lg:pt-8.5"
      >
        <RouterView v-slot="{ Component }">
          <Transition
            mode="out-in"
            enter-active-class="transition-opacity duration-150"
            enter-from-class="opacity-0"
            leave-active-class="transition-opacity duration-100"
            leave-to-class="opacity-0"
          >
            <component :is="Component" />
          </Transition>
        </RouterView>
      </main>
    </div>

    <Toaster :theme="theme" position="top-right" rich-colors close-button />
  </div>
</template>
