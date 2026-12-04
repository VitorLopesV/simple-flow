<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()

/**
 * Nome do cadastro; se não houver (login em modo mock ou conta antiga), usa o trecho do
 * e-mail antes do `@`, capitalizado — o endereço completo nunca aparece na saudação.
 */
const userName = computed(() => {
  const name = authStore.user?.name?.trim()
  if (name) return name

  const local = authStore.user?.email?.split('@')[0]?.split(/[._\-+\d]/)[0] ?? ''
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : ''
})

const GREETING = 'Olá, seja bem-vindo'
const TYPING_INTERVAL_MS = 45

/** Quantos caracteres de "saudação + espaço + nome" já foram "digitados". */
const typedCount = ref(0)
let typingTimer: ReturnType<typeof setInterval> | undefined

const fullText = computed(() =>
  userName.value ? `${GREETING} ${userName.value}` : GREETING,
)
const visibleGreeting = computed(() => fullText.value.slice(0, typedCount.value).slice(0, GREETING.length))
// O espaço separador fica no início do trecho do nome, fora do texto da saudação.
const visibleName = computed(() => fullText.value.slice(GREETING.length, typedCount.value))
const isTyping = computed(() => typedCount.value < fullText.value.length)

function stopTyping(): void {
  clearInterval(typingTimer)
  typingTimer = undefined
}

/** Efeito de máquina de escrever a cada abertura da tela; sem animação se o usuário pediu menos movimento. */
function startTyping(): void {
  stopTyping()

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    typedCount.value = fullText.value.length
    return
  }

  typedCount.value = 0
  typingTimer = setInterval(() => {
    typedCount.value += 1
    if (!isTyping.value) stopTyping()
  }, TYPING_INTERVAL_MS)
}

watch(userName, startTyping)
onMounted(startTyping)
onBeforeUnmount(stopTyping)
</script>

<template>
  <h2
    data-testid="greeting"
    :aria-label="fullText"
    class="text-foreground text-2xl font-extralight tracking-tight wrap-break-word whitespace-pre-wrap sm:text-4xl"
  >
    <span aria-hidden="true">{{ visibleGreeting }}</span>
    <span aria-hidden="true" class="text-success font-semibold">{{ visibleName }}</span>
    <span
      v-if="isTyping"
      aria-hidden="true"
      class="bg-primary ml-1 inline-block h-[0.9em] w-0.5 translate-y-[0.1em] animate-pulse"
    />
  </h2>
</template>
