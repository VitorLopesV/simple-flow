<script setup lang="ts">
import { Construction, Lock } from '@lucide/vue'

withDefaults(
  defineProps<{
    title: string
    description?: string
    /** Versão enxuta para caber dentro de uma página (ex.: um bloco do Início). */
    compact?: boolean
  }>(),
  { description: '', compact: false },
)
</script>

<template>
  <section
    class="bg-card text-card-foreground border-border rounded-card relative flex min-w-0 flex-col overflow-hidden border shadow-sm"
    aria-label="Em breve"
    data-testid="coming-soon"
  >
    <!-- Faixa de obra no topo, com as cores do tema (amarelo de aviso e fundo). -->
    <div
      class="h-2 shrink-0 bg-[repeating-linear-gradient(-45deg,var(--warning)_0,var(--warning)_12px,var(--background)_12px,var(--background)_24px)]"
      aria-hidden="true"
    />

    <div
      class="flex flex-1 flex-col items-center justify-center text-center"
      :class="compact ? 'gap-3 px-5 py-8' : 'gap-4 px-6 py-12 sm:py-16'"
    >
      <div class="relative" aria-hidden="true">
        <span
          class="bg-warning-soft text-warning flex items-center justify-center rounded-full"
          :class="compact ? 'size-14' : 'size-20'"
        >
          <Construction :class="compact ? 'size-7' : 'size-10'" />
        </span>
        <span
          class="bg-card border-border text-muted-foreground absolute -right-1 -bottom-1 flex items-center justify-center rounded-full border p-1.5"
        >
          <Lock class="size-3.5" />
        </span>
      </div>

      <span
        class="bg-warning-soft text-warning rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase"
      >
        Em obras · chega em breve
      </span>

      <div class="max-w-md">
        <h2 class="font-semibold tracking-tight" :class="compact ? 'text-lg' : 'text-xl sm:text-2xl'">{{ title }}</h2>
        <p v-if="description" class="text-muted-foreground mt-2 text-sm">{{ description }}</p>
      </div>

      <slot />

      <div v-if="$slots.actions" class="mt-1 flex flex-wrap items-center justify-center gap-2">
        <slot name="actions" />
      </div>
    </div>
  </section>
</template>
