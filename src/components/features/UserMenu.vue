<script setup lang="ts">
import { LogOut, Settings, UserRound } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import BaseButton from '@/components/common/BaseButton.vue'
import ProfileModal from '@/components/features/ProfileModal.vue'
import SettingsModal from '@/components/features/SettingsModal.vue'
import UserAvatar from '@/components/features/UserAvatar.vue'
import { notify } from '@/composables/useNotify'
import { useAuthStore } from '@/stores/authStore'
import { useHomeStore } from '@/stores/homeStore'
import { useNotificationStore } from '@/stores/notificationStore'
import { userDisplayName } from '@/utils/userName'

const router = useRouter()
const authStore = useAuthStore()
const notificationStore = useNotificationStore()
const homeStore = useHomeStore()

const root = ref<HTMLElement | null>(null)
const trigger = ref<InstanceType<typeof BaseButton> | null>(null)
const menuOpen = ref(false)
const profileOpen = ref(false)
const settingsOpen = ref(false)

const displayName = computed(() => userDisplayName(authStore.user))
/** Inclui o nome visível no rótulo, para quem usa comando de voz ou leitor de tela. */
const triggerLabel = computed(() => (displayName.value ? `Menu de usuário: ${displayName.value}` : 'Menu de usuário'))

function closeOnEscape(event: KeyboardEvent): void {
  if (event.key === 'Escape') menuOpen.value = false
}

/**
 * Clique fora pelo documento, e não por um fundo `fixed`: a barra lateral é deslocada por `translate`,
 * então um `fixed` dentro dela cobriria só a própria barra, não a tela.
 */
function closeOnClickOutside(event: MouseEvent): void {
  if (!root.value?.contains(event.target as Node)) menuOpen.value = false
}

function removeListeners(): void {
  window.removeEventListener('keydown', closeOnEscape)
  document.removeEventListener('mousedown', closeOnClickOutside)
}

// Só escuta enquanto o menu está aberto (os modais tratam o próprio Esc).
watch(menuOpen, (open) => {
  removeListeners()
  if (!open) return
  window.addEventListener('keydown', closeOnEscape)
  document.addEventListener('mousedown', closeOnClickOutside)
})
onBeforeUnmount(removeListeners)

/** Tab para fora do menu fecha, para ele não ficar aberto sobre os itens da barra lateral. */
function closeOnFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget as Node | null
  if (next && !(event.currentTarget as HTMLElement).contains(next)) menuOpen.value = false
}

/**
 * O item clicado some junto com o menu, então o foco volta antes para o botão do menu:
 * é para lá que o modal o devolve ao fechar.
 */
function openModal(modalOpen: Ref<boolean>): void {
  ;(trigger.value?.$el as HTMLElement | undefined)?.focus()
  menuOpen.value = false
  modalOpen.value = true
}

function openProfile(): void {
  openModal(profileOpen)
}

function openSettings(): void {
  openModal(settingsOpen)
}

async function logOut(): Promise<void> {
  menuOpen.value = false
  // Alertas e resumo da Home são do usuário: não podem aparecer para a próxima conta da mesma aba.
  notificationStore.reset()
  homeStore.reset()
  authStore.clearSession()
  notify.success('Deslogado com sucesso')
  await router.push({ name: 'login' })
}
</script>

<template>
  <div ref="root" class="relative flex items-center gap-1" @focusout="closeOnFocusOut">
    <BaseButton
      ref="trigger"
      variant="ghost"
      class="min-w-0 flex-1 !h-auto !gap-3 !px-2 !py-1.5 short:!py-1 !text-foreground/85 hover:!bg-success/25 focus-visible:!bg-success/25"
      :class="menuOpen && '!bg-success/25'"
      :aria-label="triggerLabel"
      aria-haspopup="menu"
      :aria-expanded="menuOpen"
      @click="menuOpen = !menuOpen"
    >
      <UserAvatar :photo-url="authStore.user?.photoUrl" class="border-border size-12 border-2 short:size-10" />
      <span class="min-w-0 flex-1 truncate text-left text-(length:--sidebar-item-size) font-medium" data-testid="user-menu-name">
        {{ displayName }}
      </span>
    </BaseButton>

    <!-- Único ponto de saída da conta: não se repete dentro do menu. -->
    <BaseButton
      variant="ghost"
      size="icon"
      class="shrink-0 cursor-pointer !text-danger !transition !duration-200 hover:!bg-transparent motion-safe:hover:scale-115 motion-safe:focus-visible:scale-115 motion-safe:active:scale-95"
      aria-label="Sair da conta"
      title="Sair da conta"
      data-testid="logout-button"
      @click="logOut"
    >
      <LogOut class="size-5" aria-hidden="true" />
    </BaseButton>

    <!-- Abre para cima, na largura da barra: fica no rodapé da barra e não pode sair da tela. -->
    <div
      v-if="menuOpen"
      role="menu"
      aria-label="Menu de usuário"
      class="border-border bg-background absolute inset-x-0 bottom-full z-50 mb-2 rounded-lg border shadow-lg"
    >
      <div class="flex flex-col gap-2 p-3">
        <BaseButton variant="outline" size="sm" full-width role="menuitem" @click="openProfile">
          <UserRound class="size-4" aria-hidden="true" />
          Meu perfil
        </BaseButton>
        <BaseButton variant="outline" size="sm" full-width role="menuitem" @click="openSettings">
          <Settings class="size-4" aria-hidden="true" />
          Configurações
        </BaseButton>
      </div>
    </div>

    <ProfileModal v-model:open="profileOpen" />
    <SettingsModal v-model:open="settingsOpen" />
  </div>
</template>
