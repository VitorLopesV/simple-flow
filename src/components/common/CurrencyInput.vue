<script setup lang="ts">
import { ref, watch } from 'vue'

import { formatDecimal, parseCurrency } from '@/utils/currencyFormatter'
import BaseInput from './BaseInput.vue'

withDefaults(
  defineProps<{
    label?: string
    error?: string
    hint?: string
    required?: boolean
    placeholder?: string
  }>(),
  { label: 'Valor', error: '', hint: '', required: false, placeholder: '0,00' },
)

/** O modelo é sempre numérico; a máscara pt-BR vive apenas no texto exibido. */
const model = defineModel<number>({ default: 0 })

const emit = defineEmits<{ blur: [] }>()

const text = ref(model.value ? formatDecimal(model.value) : '')
const field = ref<{ $el: HTMLElement } | null>(null)

/** Limite de dígitos para o valor em centavos continuar um inteiro seguro. */
const MAX_DIGITS = 13

// Sincroniza quando o valor muda por fora (ex.: abrir o form em modo edição).
watch(model, (value) => {
  if (parseCurrency(text.value) !== value) text.value = value ? formatDecimal(value) : ''
})

/** Aplica um valor em centavos: atualiza o modelo, o texto e o <input> nativo. */
function applyCents(cents: number): void {
  const amount = cents / 100
  text.value = amount ? formatDecimal(amount) : ''
  model.value = amount

  // O texto pode não mudar (ex.: tecla não numérica); força o DOM e o cursor no fim.
  const input = field.value?.$el.querySelector('input')
  if (!input) return
  input.value = text.value
  input.setSelectionRange(text.value.length, text.value.length)
}

/** Estilo caixa eletrônico: só os dígitos contam e entram pelos centavos. */
function onInput(raw: string | number | null): void {
  const digits = String(raw ?? '')
    .replace(/\D/g, '')
    .slice(0, MAX_DIGITS)
  applyCents(digits ? Number(digits) : 0)
}

/** Colar aceita `1.234,56`, `R$ 1.234,56` e `1234.56`: interpreta o valor, não os dígitos soltos. */
function onPaste(event: ClipboardEvent): void {
  event.preventDefault()
  const pasted = event.clipboardData?.getData('text') ?? ''
  applyCents(Math.min(Math.round(Math.abs(parseCurrency(pasted)) * 100), 10 ** MAX_DIGITS - 1))
}

function onBlur(): void {
  text.value = model.value ? formatDecimal(model.value) : ''
  emit('blur')
}
</script>

<template>
  <BaseInput
    ref="field"
    :model-value="text"
    :label="label"
    :error="error"
    :hint="hint"
    :required="required"
    :placeholder="placeholder"
    inputmode="numeric"
    align-right
    @update:model-value="onInput"
    @paste="onPaste"
    @blur="onBlur"
  >
    <template #prefix>R$</template>
  </BaseInput>
</template>
