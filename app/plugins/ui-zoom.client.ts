/**
 * Ctrl + roda do mouse (⌘ no Mac; a pinça do touchpad chega do mesmo jeito): aumenta
 * ou diminui a escala da interface — a mesma do Ctrl + / Ctrl − (salva neste aparelho).
 *
 * Quem usa o gesto tem prioridade: o Mapa Mental (zoom do mapa) e o visualizador de
 * PDF tratam o Ctrl + roda e chamam preventDefault(); aqui, um evento já tratado é
 * ignorado. Assim nenhum zoom, movimento ou interação desses módulos muda.
 */
import { lineDelta, wheelZoomStep } from '~/lib/ui-zoom'
import { desktop, hasDesktopApi } from '~/lib/platform'

export default defineNuxtPlugin(() => {
  let accumulated = 0
  let lastTime = 0

  window.addEventListener(
    'wheel',
    (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.defaultPrevented) return
      const zoomStep = hasDesktopApi() ? desktop().window.zoomStep : undefined
      if (!zoomStep) return
      // Sem isto, o Chromium rolaria a página (ou faria o zoom dele) junto
      event.preventDefault()
      // Gesto novo depois de uma pausa: começa a contar do zero
      if (event.timeStamp - lastTime > 400) accumulated = 0
      lastTime = event.timeStamp
      const result = wheelZoomStep(accumulated, lineDelta(event))
      accumulated = result.rest
      if (result.step) zoomStep(result.step)
    },
    { passive: false },
  )
})
