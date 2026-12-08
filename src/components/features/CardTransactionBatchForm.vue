<script setup lang="ts">
import { computed, ref } from 'vue'

import BaseButton from '@/components/common/BaseButton.vue'
import BaseSelect from '@/components/common/BaseSelect.vue'
import type { SelectOption } from '@/types/common'
import type { ExpenseType } from '@/types/expense'
import { EXPENSE_TYPE_OPTIONS } from '@/types/expense'

/**
 * Edição em lote de débitos do cartão: só categoria e tipo. O campo deixado em branco
 * mantém o valor de cada transação.
 */
defineProps<{
  /** Quantas transações serão alteradas. */
  count: number
  categories: SelectOption<string>[]
  saving?: boolean
}>()
const emit = defineEmits<{
  save: [edit: { categoryId?: string; type?: ExpenseType }]
  cancel: []
}>()

const categoryId = ref<string | null>(null)
const type = ref<string | null>(null)

const empty = computed(() => !categoryId.value && !type.value)

function onSubmit(event: Event): void {
  event.preventDefault()
  if (empty.value) return
  emit('save', {
    ...(categoryId.value && { categoryId: categoryId.value }),
    ...(type.value && { type: type.value as ExpenseType }),
  })
}
</script>

<template>
  <form class="flex flex-col gap-4" novalidate @submit="onSubmit">
    <p class="text-muted-foreground text-sm">
      A alteração vale para {{ count }} {{ count === 1 ? 'transação selecionada' : 'transações selecionadas' }}.
      Os campos deixados em branco mantêm o valor atual de cada uma.
    </p>

    <div class="grid gap-4 sm:grid-cols-2">
      <BaseSelect
        v-model="categoryId"
        label="Categoria"
        placeholder="Manter a categoria atual"
        :options="categories"
        allow-empty
      />
      <BaseSelect
        v-model="type"
        label="Tipo"
        placeholder="Manter o tipo atual"
        :options="EXPENSE_TYPE_OPTIONS"
        allow-empty
      />
    </div>

    <p v-if="empty" class="text-muted-foreground text-xs" role="status">
      Escolha uma categoria e/ou um tipo para aplicar.
    </p>

    <div class="flex justify-end gap-2 pt-2">
      <BaseButton variant="outline" :disabled="saving" @click="emit('cancel')">Cancelar</BaseButton>
      <BaseButton type="submit" :loading="saving" :disabled="empty">Aplicar</BaseButton>
    </div>
  </form>
</template>
