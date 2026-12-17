// Tamanhos de tela (composables/useLayoutSize.ts): o layout vem do tamanho e do tipo de
// tela, não do aparelho — Galaxy Z Fold fechado e aberto, celular deitado, desktop.
import { describe, expect, it } from 'vitest'
import { classifyLayout } from '~/composables/useLayoutSize'

describe('classes de tamanho', () => {
  it('tela externa do Fold (fechado) e celulares: compact', () => {
    expect(classifyLayout(344, 882, true)).toBe('compact')
    expect(classifyLayout(412, 915, true)).toBe('compact')
    expect(classifyLayout(599, 900, true)).toBe('compact')
  })

  it('tela interna do Fold (aberto), em pé e deitado: medium', () => {
    expect(classifyLayout(690, 829, true)).toBe('medium')
    expect(classifyLayout(750, 832, true)).toBe('medium')
    expect(classifyLayout(829, 690, true)).toBe('medium')
  })

  it('celular deitado (largo, mas baixo): medium, não o layout do desktop', () => {
    expect(classifyLayout(882, 344, true)).toBe('medium')
    expect(classifyLayout(915, 412, true)).toBe('medium')
  })

  it('tablet grande com toque e desktop com mouse: expanded', () => {
    expect(classifyLayout(1024, 768, true)).toBe('expanded')
    expect(classifyLayout(760, 520, false)).toBe('expanded')
    expect(classifyLayout(1280, 820, false)).toBe('expanded')
  })
})

describe('Ctrl + roda do mouse (escala da interface)', async () => {
  const { lineDelta, wheelZoomStep } = await import('~/lib/ui-zoom')

  it('um clique da roda é um passo, para cima aumenta', () => {
    expect(wheelZoomStep(0, -100)).toEqual({ step: 1, rest: 0 })
    expect(wheelZoomStep(0, 100)).toEqual({ step: -1, rest: 0 })
    // Interface ampliada: o clique da roda chega menor, mas ainda é um passo
    expect(wheelZoomStep(0, -50).step).toBe(1)
    // Interface reduzida: chega maior, mas continua um passo só
    expect(wheelZoomStep(0, 300)).toEqual({ step: -1, rest: 0 })
  })

  it('touchpad: movimentos pequenos somam até um passo', () => {
    let rest = 0
    const steps: number[] = []
    for (let i = 0; i < 12; i++) {
      const result = wheelZoomStep(rest, -10)
      rest = result.rest
      if (result.step) steps.push(result.step)
    }
    expect(steps).toEqual([1, 1])
  })

  it('roda medida em linhas', () => {
    expect(lineDelta({ deltaY: 3, deltaMode: 1 })).toBe(120)
    expect(lineDelta({ deltaY: 100, deltaMode: 0 })).toBe(100)
  })
})
