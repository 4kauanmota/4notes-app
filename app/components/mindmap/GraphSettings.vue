<script setup lang="ts">
/**
 * Configurações do Mapa Mental (Configurações › Módulos): o que mostrar e o estilo
 * dos nós. Guardadas no workspace (.4notes/mindmap.json). "Reorganizar o mapa"
 * fica no próprio mapa (barra de cima e clique direito no vazio).
 */
import { computed } from 'vue'
import { WRAP_WIDTH_MAX, WRAP_WIDTH_MIN } from '~/lib/mindmap/labels'
import type { GraphSettings } from '~/lib/mindmap/repository'
import { useMindmapStore } from '~/stores/mindmap'

const mindmap = useMindmapStore()

function bind<K extends keyof GraphSettings>(key: K) {
  return computed({
    get: () => mindmap.state.settings[key],
    set: (value: GraphSettings[K]) => mindmap.updateSettings({ [key]: value } as Partial<GraphSettings>),
  })
}

const showOrphans = bind('showOrphans')
const nodeStyle = bind('nodeStyle')
const labels = bind('labels')
const labelOverflow = bind('labelOverflow')
const labelWrapWidth = bind('labelWrapWidth')
const newNoteFormat = bind('newNoteFormat')

const FORMATS: { value: GraphSettings['newNoteFormat']; label: string }[] = [
  { value: 'note', label: 'Nota' },
  { value: 'postit', label: 'Post-it' },
  { value: 'ask', label: 'Perguntar' },
]

const NODE_STYLES: { value: GraphSettings['nodeStyle']; label: string }[] = [
  { value: 'circle', label: 'Círculos' },
  { value: 'card', label: 'Cards' },
]
const LABELS: { value: GraphSettings['labels']; label: string }[] = [
  { value: 'selected', label: 'Ao selecionar' },
  { value: 'auto', label: 'Com zoom' },
  { value: 'always', label: 'Sempre' },
]
const OVERFLOW: { value: GraphSettings['labelOverflow']; label: string }[] = [
  { value: 'truncate', label: 'Cortar' },
  { value: 'full', label: 'Inteiro' },
  { value: 'wrap', label: 'Quebrar linha' },
]

function onWrapWidth(event: Event) {
  labelWrapWidth.value = Number((event.target as HTMLInputElement).value)
}
</script>

<template>
  <SettingRow label="Formato das novas notas" help="Nota abre ao lado para editar; Post-it é editado direto no mapa. Perguntar deixa escolher a cada vez.">
    <UiSegmented v-model="newNoteFormat" size="sm" :options="FORMATS" aria-label="Formato das novas notas" />
  </SettingRow>
  <SettingRow label="Notas sem conexões" help="Mostra no mapa também as notas que não têm nenhuma conexão.">
    <UiSwitch v-model="showOrphans" label="Notas sem conexões" />
  </SettingRow>
  <SettingRow label="Estilo dos nós" help="Círculos transforma os itens do mapa mental em bolinhas; Cards, em cards.">
    <UiSegmented v-model="nodeStyle" size="sm" :options="NODE_STYLES" aria-label="Estilo dos nós" />
  </SettingRow>
  <SettingRow label="Nomes grandes" help="Cortar termina o nome com “…”; Inteiro mostra tudo numa linha; Quebrar linha usa mais de uma linha.">
    <UiSegmented v-model="labelOverflow" size="sm" :options="OVERFLOW" aria-label="Nomes grandes" />
  </SettingRow>
  <SettingRow v-if="labelOverflow === 'wrap'" label="Quebrar a partir de" help="Largura em que o nome começa a ir para a linha de baixo.">
    <span class="wrap-width">
      <input
        type="range"
        :min="WRAP_WIDTH_MIN"
        :max="WRAP_WIDTH_MAX"
        step="20"
        :value="labelWrapWidth"
        aria-label="Quebrar a partir de"
        data-setting="label-wrap-width"
        @input="onWrapWidth"
      />
      <span class="wrap-value">{{ labelWrapWidth }} px</span>
    </span>
  </SettingRow>
  <SettingRow v-if="nodeStyle === 'circle'" label="Nomes das notas" help="Quando o nome aparece ao lado das bolinhas.">
    <UiSegmented v-model="labels" size="sm" :options="LABELS" aria-label="Nomes das notas" />
  </SettingRow>
</template>

<style scoped>
.wrap-width {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.wrap-width input {
  width: 150px;
  accent-color: var(--primary);
}
.wrap-value {
  min-width: 52px;
  color: var(--text-2);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
</style>
