// Telas de toque e tamanhos de tela: o layout (compact / medium / expanded), o toque
// prolongado como clique direito e o botão "voltar" do Android. No desktop com mouse
// só o layout é medido (fica "expanded") — nada muda. A densidade da interface
// (composables/useDensity.ts) também entra aqui, antes do primeiro desenho.
import { installBackButton } from '~/composables/useBackButton'
import { initDensity } from '~/composables/useDensity'
import { installLayoutSize } from '~/composables/useLayoutSize'
import { installLongPress } from '~/lib/touch/long-press'

export default defineNuxtPlugin(() => {
  installLayoutSize()
  initDensity()
  installLongPress()
  void installBackButton()
})
