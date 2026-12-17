/**
 * Ctrl + roda do mouse → passos da escala da interface (regra pura; plugins/ui-zoom.client.ts).
 *
 * Cada "clique" da roda é um passo (no máximo um por evento: com a interface maior ou
 * menor, o navegador mede o clique da roda com outro tamanho). O touchpad manda muitos
 * eventos pequenos: eles vão somando até completar um passo, para a escala não disparar.
 */

/** Quanto a roda precisa andar (px) para um passo da escala. */
export const WHEEL_STEP = 50

/** deltaY em pixels (algumas rodas medem em linhas ou páginas). */
export function lineDelta(event: Pick<WheelEvent, 'deltaY' | 'deltaMode'>): number {
  return event.deltaMode === 1 ? event.deltaY * 40 : event.deltaMode === 2 ? event.deltaY * 800 : event.deltaY
}

/**
 * Soma o movimento novo ao que sobrou e devolve o passo a dar (1 = aumentar, ou seja,
 * roda para cima; −1 = diminuir; 0 = ainda não) e o resto para o próximo evento.
 */
export function wheelZoomStep(accumulated: number, deltaY: number): { step: 1 | -1 | 0; rest: number } {
  const total = accumulated - deltaY
  if (total >= WHEEL_STEP) return { step: 1, rest: 0 }
  if (total <= -WHEEL_STEP) return { step: -1, rest: 0 }
  return { step: 0, rest: total }
}
