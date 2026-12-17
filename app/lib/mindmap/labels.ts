/**
 * Nome das notas no Mapa Mental quando ele é grande (Configurações › Mapa Mental):
 *
 *  - "truncate": corta o nome e termina com "…" (o comportamento de sempre);
 *  - "full":     o nome inteiro numa linha só (o card cresce o que precisar);
 *  - "wrap":     o nome quebra em várias linhas a partir de `wrapWidth` pixels.
 *
 * Regra pura (sem canvas): quem desenha passa a função que mede o texto.
 */
export type LabelOverflow = 'truncate' | 'full' | 'wrap'

/** Largura (px) a partir da qual o nome quebra a linha: limites e padrão do controle. */
export const WRAP_WIDTH_MIN = 100
export const WRAP_WIDTH_MAX = 480
export const WRAP_WIDTH_DEFAULT = 200

export const isLabelOverflow = (value: unknown): value is LabelOverflow => value === 'truncate' || value === 'full' || value === 'wrap'

export function clampWrapWidth(value: unknown): number {
  const number = typeof value === 'number' && Number.isFinite(value) ? value : WRAP_WIDTH_DEFAULT
  return Math.round(Math.min(WRAP_WIDTH_MAX, Math.max(WRAP_WIDTH_MIN, number)))
}

/** Corta em `maxChars` caracteres, terminando com "…". */
export function truncateLabel(title: string, maxChars: number): string {
  return title.length > maxChars ? `${title.slice(0, maxChars - 1).trimEnd()}…` : title
}

/**
 * Quebra o texto em linhas de até `maxWidth` (medidas por `measure`). Quebra nos
 * espaços; uma palavra maior que a linha inteira é partida no meio.
 */
export function wrapLabel(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ['']
  const lines: string[] = []
  let line = ''
  const pushWord = (word: string) => {
    const candidate = line ? `${line} ${word}` : word
    if (measure(candidate) <= maxWidth) {
      line = candidate
      return
    }
    if (line) lines.push(line)
    line = ''
    // Palavra sozinha maior que a linha: parte em pedaços que caibam
    let rest = word
    while (measure(rest) > maxWidth && rest.length > 1) {
      let cut = rest.length - 1
      while (cut > 1 && measure(rest.slice(0, cut)) > maxWidth) cut--
      lines.push(rest.slice(0, cut))
      rest = rest.slice(cut)
    }
    line = rest
  }
  for (const word of words) pushWord(word)
  if (line) lines.push(line)
  return lines
}

/** As linhas do nome de uma nota, conforme a configuração. */
export function labelLines(
  title: string,
  options: { overflow: LabelOverflow; maxChars: number; wrapWidth: number },
  measure: (text: string) => number,
): string[] {
  if (options.overflow === 'full') return [title]
  if (options.overflow === 'wrap') return wrapLabel(title, options.wrapWidth, measure)
  return [truncateLabel(title, options.maxChars)]
}
