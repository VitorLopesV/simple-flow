<script setup lang="ts" generic="T extends string">
export interface ToggleOption<V extends string = string> {
  value: V
  label: string
  /** Dica exibida ao passar o mouse. */
  title?: string
}

withDefaults(defineProps<{
  /** Nome acessível do grupo — diz o que os botões controlam. */
  label: string
  options: ToggleOption<T>[]
  /** `lg` tem a altura dos botões de ação da página (h-11), para ficarem alinhados. */
  size?: 'md' | 'lg'
}>(), { size: 'md' })

const selected = defineModel<T>({ required: true })
</script>

<template>
  <!-- `-my-1`: o grupo é mais alto que o título, e sem isso o cabeçalho do card cresce
       e desalinha a borda em relação aos cards vizinhos. -->
  <div
    class="border-border flex items-center gap-0.5 rounded-lg border p-0.5"
    :class="size === 'lg' ? 'h-11 w-full sm:w-fit' : '-my-1'"
    role="group"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :title="option.title"
      :aria-pressed="selected === option.value"
      class="focus-visible:outline-ring rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
      :class="[
        size === 'lg' ? 'h-full flex-1 px-4 text-sm sm:flex-none' : 'px-2.5 py-1 text-xs',
        selected === option.value
          ? 'bg-success text-success-foreground'
          : 'text-muted-foreground hover:bg-success/25 hover:text-foreground',
      ]"
      @click="selected = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
