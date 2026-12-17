/**
 * Densidade da interface (Configurações › Geral › Aparência):
 *
 *  - "spacious": mais espaço entre as coisas, áreas e botões maiores;
 *  - "normal":   o equilíbrio de sempre;
 *  - "compact":  menos espaço e controles menores — cabe mais na tela (telas pequenas,
 *                monitores na vertical).
 *
 * Marca o <html> com data-density="spacious|compact" (normal = sem o atributo). O CSS
 * faz o resto: o que vale para o app inteiro em assets/css/density.css; o de cada
 * componente no <style> dele (html[data-density='compact'] .classe …).
 *
 * É deste aparelho (como o zoom da interface): o monitor vertical pode usar a compacta
 * e o celular, a normal. Fica no armazenamento local do app, para valer já ao abrir.
 */
import { reactive, readonly } from 'vue'

export type Density = 'spacious' | 'normal' | 'compact'

const STORAGE_KEY = '4notes:density'

export const isDensity = (value: unknown): value is Density => value === 'spacious' || value === 'normal' || value === 'compact'

const state = reactive({ density: 'normal' as Density })

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null
  } catch {
    return null
  }
}

function apply(density: Density): void {
  state.density = density
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (density === 'normal') delete root.dataset.density
  else root.dataset.density = density
}

/** Chamado uma vez, antes de a interface aparecer (plugins/touch.client.ts). */
export function initDensity(): void {
  const saved = storage()?.getItem(STORAGE_KEY)
  apply(isDensity(saved) ? saved : 'normal')
}

export function setDensity(density: Density): void {
  if (!isDensity(density)) return
  apply(density)
  try {
    storage()?.setItem(STORAGE_KEY, density)
  } catch {
    // Sem armazenamento: vale até fechar o app
  }
}

export function useDensity() {
  return { density: readonly(state), setDensity }
}
