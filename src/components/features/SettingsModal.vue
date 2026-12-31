<script setup lang="ts">
import { Folder, FolderOpen, Trash2 } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'

import BaseButton from '@/components/common/BaseButton.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import BaseToggleGroup, { type ToggleOption } from '@/components/common/BaseToggleGroup.vue'
import { useExportFolder } from '@/composables/useFolderPreference'
import { notify } from '@/composables/useNotify'
import { useTheme, type ThemePreference } from '@/composables/useTheme'
import { supportsFolderAccess } from '@/utils/folderAccess'

const HINT_ID = 'export-folder-hint'

const THEME_OPTIONS: ToggleOption<ThemePreference>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
]

const open = defineModel<boolean>('open', { default: false })

const { preference, setTheme } = useTheme()
const { folderName, load, choose, remove } = useExportFolder()

const supported = supportsFolderAccess()
/** O seletor é do sistema: um segundo clique com ele aberto geraria erro. */
const choosing = ref(false)
const chooseButton = ref<InstanceType<typeof BaseButton> | null>(null)

const hint = computed(() =>
  supported
    ? 'O navegador não aceita Downloads, Documentos ou Área de Trabalho direto: escolha ou crie uma subpasta. Vale só neste aparelho.'
    : 'Escolher a pasta só funciona no Chrome e no Edge, no computador.',
)

watch(open, (isOpen) => {
  if (isOpen) void load()
})

async function chooseFolder(): Promise<void> {
  if (!supported || choosing.value) return
  choosing.value = true
  try {
    if (await choose()) notify.success('Pasta dos arquivos exportados definida', folderName.value ?? undefined)
  } catch {
    notify.error('Não foi possível usar essa pasta. Tente outra.')
  } finally {
    choosing.value = false
  }
}

async function removeFolder(): Promise<void> {
  try {
    await remove()
  } catch {
    notify.error('Não foi possível remover a pasta. Tente de novo.')
    return
  }
  notify.success('Pasta removida', 'Os arquivos exportados voltam a ir para Downloads.')
  // O botão "Remover" some da tela: sem isto o foco sairia do modal.
  await nextTick()
  ;(chooseButton.value?.$el as HTMLElement | undefined)?.focus()
}
</script>

<template>
  <BaseModal v-model:open="open" title="Configurações" description="Preferências deste aparelho.">
    <section aria-labelledby="theme-title" class="mb-6 flex flex-col gap-3">
      <h3 id="theme-title" class="text-sm font-medium">Tema</h3>
      <BaseToggleGroup
        :model-value="preference"
        :options="THEME_OPTIONS"
        label="Tema"
        size="lg"
        data-testid="theme-toggle"
        @update:model-value="setTheme"
      />
      <p class="text-muted-foreground text-xs">Em "Sistema", o app acompanha o tema do aparelho.</p>
    </section>

    <section aria-labelledby="export-folder-title" class="flex flex-col gap-3">
      <h3 id="export-folder-title" class="text-sm font-medium">Pasta dos arquivos exportados</h3>

      <div class="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
        <div class="flex min-w-0 flex-1 basis-40 items-center gap-3" :class="!supported && 'opacity-60'">
          <Folder class="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
          <div class="min-w-0" role="status" data-testid="export-folder">
            <p class="truncate text-sm font-medium" :title="folderName ?? undefined">{{ folderName ?? 'Downloads' }}</p>
            <p v-if="!folderName" class="text-muted-foreground text-xs">Nenhuma pasta escolhida</p>
          </div>
        </div>

        <div class="flex shrink-0 gap-2">
          <!-- `aria-disabled` em vez de `disabled`: o botão segue focável, e o leitor de tela lê a explicação. -->
          <BaseButton
            ref="chooseButton"
            variant="outline"
            size="sm"
            :aria-label="folderName ? 'Alterar a pasta dos arquivos exportados' : undefined"
            :aria-describedby="HINT_ID"
            :aria-disabled="!supported || undefined"
            :class="!supported && 'cursor-not-allowed opacity-50 hover:!bg-card'"
            data-testid="choose-export-folder"
            @click="chooseFolder"
          >
            <FolderOpen class="size-4" aria-hidden="true" />
            {{ folderName ? 'Alterar' : 'Escolher pasta' }}
          </BaseButton>
          <BaseButton
            v-if="folderName"
            variant="ghost"
            size="sm"
            aria-label="Remover a pasta dos arquivos exportados"
            data-testid="remove-export-folder"
            @click="removeFolder"
          >
            <Trash2 class="text-danger size-4" aria-hidden="true" />
            Remover
          </BaseButton>
        </div>
      </div>

      <p :id="HINT_ID" class="text-muted-foreground text-xs">{{ hint }}</p>
    </section>
  </BaseModal>
</template>
