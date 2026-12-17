<script setup lang="ts">
/**
 * Camada dos Post-its (1.7.5): o texto de cada Post-it, por cima do <canvas> do mapa.
 *
 * O canvas (lib/mindmap/graph-view.ts) desenha o papel, a seleção e a alça de
 * redimensionar, e cuida de arrastar, conectar e selecionar. Esta camada só mostra o
 * texto com a formatação das notas (o mesmo editor) e acompanha a câmera a cada quadro
 * (place). Fora da edição ela não recebe o mouse: clicar, arrastar e dar zoom continuam
 * sendo do mapa. Em edição, o Post-it recebe o mouse e o teclado; Esc termina.
 */
import { nextTick, ref, watch } from 'vue'
import MarkdownEditor from '~/components/editor/MarkdownEditor.vue'
import type { MentionHost } from '~/lib/editor/host'
import type { PostitBox } from '~/lib/mindmap/graph-view'

export interface PostitItem {
  /** Id do nó ("note:Post-it x.md"). */
  nodeId: string
  noteId: string
  key: string
  content: string
}

const props = defineProps<{
  items: PostitItem[]
  /** Nó em edição. */
  editingId: string | null
  assetBase: string
  mentions: MentionHost
}>()

const emit = defineEmits<{
  update: [noteId: string, content: string]
  stop: []
  /** Ctrl + roda sobre o Post-it em edição: zoom do mapa. */
  wheel: [event: WheelEvent]
}>()

const world = ref<HTMLElement>()
const boxes = new Map<string, HTMLElement>()
const editors = new Map<string, InstanceType<typeof MarkdownEditor>>()

// As refs de função são chamadas de novo a cada renderização (null na antiga, o
// elemento na nova, em qualquer ordem): o null não apaga, para não perder o elemento.
// Um Post-it que saiu fica no mapa até a camada ser desmontada, sem efeito (place só
// mexe nos que o mapa ainda desenha).
function setBox(nodeId: string, element: unknown) {
  if (element instanceof HTMLElement) boxes.set(nodeId, element)
}

function setEditor(nodeId: string, editor: unknown) {
  if (editor) editors.set(nodeId, editor as InstanceType<typeof MarkdownEditor>)
}

/** Chamado a cada quadro do mapa: câmera e onde cada Post-it está. */
function place(camera: { x: number; y: number; k: number }, postits: PostitBox[]) {
  if (world.value) world.value.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.k})`
  for (const box of postits) {
    const element = boxes.get(box.id)
    if (!element) continue
    element.style.transform = `translate(${box.x}px, ${box.y}px)`
    element.style.width = `${box.w}px`
    element.style.height = `${box.h}px`
    element.style.opacity = String(Math.min(1, box.alpha * 1.2))
  }
}

// Começou a editar: cursor no fim do texto
watch(
  () => props.editingId,
  async (id) => {
    if (!id) return
    await nextTick()
    editors.get(id)?.focusEnd()
  },
)

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented) return
  event.preventDefault()
  ;(document.activeElement as HTMLElement | null)?.blur()
  emit('stop')
}

function onWheel(event: WheelEvent) {
  if (!(event.ctrlKey || event.metaKey)) return
  event.preventDefault()
  emit('wheel', event)
}

defineExpose({ place })
</script>

<template>
  <div class="postit-layer">
    <div ref="world" class="postit-world">
      <div
        v-for="item in items"
        :key="item.nodeId"
        :ref="(element) => setBox(item.nodeId, element)"
        class="postit"
        :class="{ editing: item.nodeId === editingId }"
        :data-postit="item.noteId"
        @keydown="onKeydown"
        @wheel="onWheel"
      >
        <MarkdownEditor
          :ref="(editor) => setEditor(item.nodeId, editor)"
          :doc-key="item.key"
          :model-value="item.content"
          :asset-base="assetBase"
          :mentions="mentions"
          toolbar-overflow
          placeholder="Escreva aqui…"
          @update:model-value="(value) => emit('update', item.noteId, value)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.postit-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.postit-world {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  transform-origin: 0 0;
}
.postit {
  position: absolute;
  top: 0;
  left: 0;
  /* A faixa de cima (desenhada no canvas) fica livre */
  padding-top: 8px;
  pointer-events: none;
  /* Até o primeiro quadro do mapa dizer onde ele fica */
  opacity: 0;
  --editor-padding-x: 12px;
  --editor-padding-top: 4px;
  --editor-padding-bottom: 10px;
  --editor-font-size: 14px;
}
/* Fora da edição o texto não rola nem pega o mouse (o mapa cuida de tudo) */
.postit:not(.editing) :deep(.cm-scroller) {
  overflow: hidden;
}
.postit:not(.editing) :deep(.cm-cursorLayer) {
  display: none;
}
.postit.editing {
  pointer-events: auto;
  /* Por cima dos outros Post-its enquanto edita */
  z-index: 1;
}
.postit :deep(.cm-placeholder) {
  color: var(--text-3);
}
</style>
