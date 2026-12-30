<script setup lang="ts">
import { CalendarCheck, CalendarRange, House, ListChecks, Lock, X } from '@lucide/vue'
import type { Component } from 'vue'
import { RouterLink } from 'vue-router'

import BaseButton from '@/components/common/BaseButton.vue'
import UserMenu from '@/components/features/UserMenu.vue'
import cardsIcon from '@/img/cards_pane_icon.svg'
import dashboardIcon from '@/img/dashboard_pane_icon.svg'
import inflowIcon from '@/img/financial_inflow_pane_icon.svg'
import outflowIcon from '@/img/financial_outflow_pane_icon.svg'
import { ORGANIZATION_LOCKED } from '@/utils/features'
import { iconMaskStyle } from '@/utils/iconMask'

// Mesma imagem do favicon (public/logo_website.svg).
const simpleFlowLogo = '/logo_website.svg'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

interface MenuItem {
  route: string
  label: string
  /** Ícone Lucide, para itens sem SVG próprio. */
  lucide?: Component
  /** URL do SVG; vira máscara para herdar a cor do item (hover e ativo). Sem ele, o item usa o ícone Lucide da Home. */
  icon?: string
  /** Classe de tamanho do ícone; o padrão acompanha `--sidebar-icon`. */
  iconSize?: string
  /** Módulo ainda bloqueado: o item fica cinza, não é clicável e leva o selo "Em breve". */
  locked?: boolean
}

interface MenuGroup {
  id: string
  /** Título do módulo; sem ele (Home) o grupo não exibe cabeçalho. */
  title?: string
  items: MenuItem[]
}

/** Itens agrupados por módulo; novos módulos entram como novos grupos. */
const groups: MenuGroup[] = [
  { id: 'home', items: [{ route: 'home', label: 'Início' }] },
  {
    id: 'finance',
    title: 'Finanças',
    items: [
      { route: 'dashboard', label: 'Dashboard', icon: dashboardIcon },
      { route: 'incomes', label: 'Entradas', icon: inflowIcon, iconSize: 'size-(--sidebar-icon-lg)' },
      { route: 'expenses', label: 'Saídas', icon: outflowIcon, iconSize: 'size-(--sidebar-icon-lg)' },
      { route: 'cards', label: 'Cartões', icon: cardsIcon },
    ],
  },
  {
    id: 'organization',
    title: 'Organização',
    items: [
      { route: 'tasks', label: 'Tarefas', lucide: ListChecks, locked: ORGANIZATION_LOCKED },
      { route: 'routine', label: 'Rotina', lucide: CalendarCheck, locked: ORGANIZATION_LOCKED },
      { route: 'sprint', label: 'Sprint', lucide: CalendarRange, locked: ORGANIZATION_LOCKED },
    ],
  },
]
</script>

<template>
  <!-- Backdrop apenas no mobile, quando o menu está aberto -->
  <div
    v-if="open"
    class="bg-overlay fixed inset-0 z-30 lg:hidden"
    aria-hidden="true"
    @click="emit('close')"
  />

  <aside
    id="main-menu"
    class="bg-card border-border fixed inset-y-0 left-0 z-40 flex w-(--sidebar-width) max-w-[85vw] flex-col border-r transition-transform duration-200 lg:translate-x-0"
    :class="open ? 'translate-x-0' : '-translate-x-full'"
    :aria-hidden="!open ? 'true' : undefined"
  >
    <div class="relative flex items-center px-(--sidebar-pad-x) pt-(--sidebar-logo-pt) pb-(--sidebar-logo-pb)">
      <!-- Logo (favicon) alinhada à esquerda, onde começam os botões do menu, com o nome ao lado, formando um único botão. Hover/foco dão zoom e brilho verde no conjunto; o clique "afunda" ambos. Zoom só sem prefers-reduced-motion. -->
      <RouterLink
        :to="{ name: 'home' }"
        class="focus-visible:ring-success/50 flex cursor-pointer items-center gap-(--sidebar-gap) rounded-lg outline-none transition duration-200 hover:drop-shadow-[0_0_10px_var(--success)] focus-visible:ring-2 focus-visible:drop-shadow-[0_0_10px_var(--success)] motion-safe:hover:scale-105 motion-safe:focus-visible:scale-105 motion-safe:active:scale-95"
        @click="emit('close')"
      >
        <img :src="simpleFlowLogo" alt="" class="block size-(--sidebar-logo) shrink-0" />
        <span class="text-foreground text-(length:--sidebar-title-size) font-semibold">SimpleFlow</span>
      </RouterLink>

      <BaseButton
        variant="ghost"
        size="icon"
        class="absolute top-3 right-3 lg:hidden"
        aria-label="Fechar menu"
        @click="emit('close')"
      >
        <X class="size-4" aria-hidden="true" />
      </BaseButton>
    </div>

    <nav class="flex flex-1 flex-col gap-(--sidebar-nav-gap) overflow-y-auto px-4 pb-4 short:gap-4 short:pb-1" aria-label="Navegação principal">
      <section v-for="group in groups" :key="group.id" :aria-labelledby="group.title ? `menu-group-${group.id}` : undefined">
        <h2
          v-if="group.title"
          :id="`menu-group-${group.id}`"
          class="text-muted-foreground mb-1 px-(--sidebar-item-pad-x) text-xs font-semibold uppercase tracking-wide"
        >
          {{ group.title }}
        </h2>
        <ul class="space-y-1">
          <li v-for="item in group.items" :key="item.route">
            <!-- O vue-router já define aria-current="page" no link da rota ativa. Item bloqueado não é link: fica cinza e sem clique. -->
            <component
              :is="item.locked ? 'span' : RouterLink"
              v-bind="item.locked ? { 'aria-disabled': 'true' } : { to: { name: item.route }, activeClass: 'router-link-active bg-success', onClick: () => emit('close') }"
              class="flex items-center gap-3 rounded-lg px-(--sidebar-item-pad-x) py-(--sidebar-item-pad-y) text-(length:--sidebar-item-size) font-medium group outline-none transition duration-200"
              :class="
                item.locked
                  ? 'text-muted-foreground cursor-not-allowed select-none'
                  : 'text-[#D1D1D1] [&.router-link-active]:text-[#212121] [&:not(.router-link-active)]:hover:bg-success/25 [&:not(.router-link-active)]:focus-visible:bg-success/25 motion-safe:hover:scale-105 motion-safe:hover:-translate-y-0.5 motion-safe:focus-visible:scale-105 motion-safe:focus-visible:-translate-y-0.5 motion-safe:active:scale-100 motion-safe:active:translate-y-0'
              "
            >
              <span
                v-if="item.icon"
                class="inline-block shrink-0 bg-current"
                :class="[item.iconSize ?? 'size-(--sidebar-icon)', item.locked && 'opacity-50']"
                :style="iconMaskStyle(item.icon)"
                aria-hidden="true"
              />
              <component
                :is="item.lucide ?? House"
                v-else
                class="size-(--sidebar-icon) shrink-0"
                :class="item.locked && 'opacity-50'"
                aria-hidden="true"
              />
              <!-- Só o ícone e o nome ficam apagados; o selo "Em breve" mantém o amarelo de aviso. -->
              <span :class="item.locked && 'opacity-50'">{{ item.label }}</span>
              <span
                v-if="item.locked"
                class="bg-warning-soft text-warning ml-auto flex shrink-0 items-center gap-1 rounded-full whitespace-nowrap px-2 py-0.5 text-[0.65rem] font-semibold uppercase"
                data-testid="menu-locked-badge"
              >
                <Lock class="size-3" aria-hidden="true" />
                Em breve
              </span>
            </component>
          </li>
        </ul>
      </section>
    </nav>

    <!-- Fora do <nav> que rola: o perfil fica sempre visível, mesmo em telas baixas (onde o rodapé encolhe para os itens caberem sem rolagem). -->
    <div class="px-4 pt-2 pb-4 short:pt-1 short:pb-2">
      <UserMenu />
    </div>
  </aside>
</template>
