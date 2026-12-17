/**
 * Modelo do Mapa Mental (regras puras: sem Vue e sem disco).
 *
 *   mindmap/
 *   ├── Principal/           ← cada mapa é uma pasta
 *   │   ├── mapa.json        ← conexões e cores das notas deste mapa
 *   │   ├── Godot.md         ← cada nó é uma nota .md (só o texto)
 *   │   └── Game Design.md
 *   └── Estudos/
 *       └── …
 *
 * mapa.json:
 * {
 *   "app": "4notes", "version": 1,
 *   "connections": [{ "from": "Godot", "to": "Game Design" }],
 *   "colors": { "Godot": "blue" },
 *   "postits": { "Post-it 4k2m9x1a": { "w": 220, "h": 160 } }
 * }
 * "postits" (1.7.5): notas mostradas como Post-it (o texto direto no mapa), com o
 * tamanho de cada uma. A nota continua sendo um .md comum: sair da lista a transforma
 * de volta em nota. Chaves que esta versão não conhece continuam no arquivo.
 * As notas são referenciadas pelo título (= nome do arquivo sem ".md").
 * A conexão guarda o sentido em que foi criada (a seta vai de "from" para "to"),
 * mas duas notas têm no máximo uma conexão entre si.
 */
import { isPaletteColor, type PaletteColor } from '../colors'
import { nameKey } from '../files/filename'

export const MAP_FILE = 'mapa.json'
export const DEFAULT_MAP_NAME = 'Principal'

export interface Connection {
  from: string
  to: string
}

export interface PostitSize {
  w: number
  h: number
}

export interface MapFile {
  connections: Connection[]
  colors: Record<string, PaletteColor>
  /** Notas mostradas como Post-it → tamanho (1.7.5). */
  postits: Record<string, PostitSize>
  /** Chaves de outra versão do 4notes (continuam no arquivo). */
  extra?: Record<string, unknown>
}

export const emptyMapFile = (): MapFile => ({ connections: [], colors: {}, postits: {} })

/** Tamanho de um Post-it novo e os limites do redimensionamento. */
export const POSTIT_DEFAULT: PostitSize = { w: 200, h: 150 }
export const POSTIT_MIN: PostitSize = { w: 110, h: 70 }
export const POSTIT_MAX: PostitSize = { w: 900, h: 900 }

export function clampPostitSize(size: PostitSize): PostitSize {
  return {
    w: Math.round(Math.min(POSTIT_MAX.w, Math.max(POSTIT_MIN.w, size.w))),
    h: Math.round(Math.min(POSTIT_MAX.h, Math.max(POSTIT_MIN.h, size.h))),
  }
}

const KNOWN_KEYS = new Set(['app', 'version', 'connections', 'colors', 'postits'])

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

/** Chave de uma conexão sem sentido (A–B = B–A), ignorando maiúsculas/minúsculas. */
export function connectionKey(a: string, b: string): string {
  const [x, y] = [nameKey(a), nameKey(b)].sort()
  return `${x}\u0000${y}`
}

/** Lê o mapa.json de forma tolerante (arquivo editado à mão não quebra o app). */
export function normalizeMapFile(raw: unknown): MapFile {
  const data = isObject(raw) ? raw : {}
  const connections: Connection[] = []
  const seen = new Set<string>()
  for (const item of Array.isArray(data.connections) ? data.connections : []) {
    if (!isObject(item) || typeof item.from !== 'string' || typeof item.to !== 'string') continue
    const from = item.from.trim()
    const to = item.to.trim()
    if (!from || !to || nameKey(from) === nameKey(to)) continue
    const key = connectionKey(from, to)
    if (seen.has(key)) continue
    seen.add(key)
    connections.push({ from, to })
  }
  const colors: Record<string, PaletteColor> = {}
  if (isObject(data.colors)) {
    for (const [title, color] of Object.entries(data.colors)) if (title.trim() && isPaletteColor(color)) colors[title.trim()] = color
  }
  const postits: Record<string, PostitSize> = {}
  if (isObject(data.postits)) {
    for (const [title, size] of Object.entries(data.postits)) {
      if (!title.trim()) continue
      const raw = isObject(size) ? size : {}
      const w = typeof raw.w === 'number' && Number.isFinite(raw.w) ? raw.w : POSTIT_DEFAULT.w
      const h = typeof raw.h === 'number' && Number.isFinite(raw.h) ? raw.h : POSTIT_DEFAULT.h
      postits[title.trim()] = clampPostitSize({ w, h })
    }
  }
  const result: MapFile = { connections, colors, postits }
  const extra = Object.fromEntries(Object.entries(data).filter(([key]) => !KNOWN_KEYS.has(key)))
  if (Object.keys(extra).length) result.extra = extra
  return result
}

export function serializeMapFile(data: MapFile): string {
  const body: Record<string, unknown> = { app: '4notes', version: 1, ...data.extra, connections: data.connections, colors: data.colors }
  if (Object.keys(data.postits).length) body.postits = data.postits
  return `${JSON.stringify(body, null, 2)}\n`
}

/** Tamanho do Post-it de uma nota (null = a nota é uma nota comum). */
export function postitOf(data: MapFile, title: string): PostitSize | null {
  const key = nameKey(title)
  for (const [name, size] of Object.entries(data.postits)) if (nameKey(name) === key) return size
  return null
}

/** Põe (com o tamanho) ou tira (null) uma nota da lista de Post-its. */
export function withPostit(data: MapFile, title: string, size: PostitSize | null): MapFile {
  const key = nameKey(title)
  const postits = Object.fromEntries(Object.entries(data.postits).filter(([name]) => nameKey(name) !== key))
  if (size) postits[title] = clampPostitSize(size)
  return { ...data, postits }
}

export function findConnection(connections: Connection[], a: string, b: string): Connection | undefined {
  const key = connectionKey(a, b)
  return connections.find((connection) => connectionKey(connection.from, connection.to) === key)
}

/** Conexões de uma nota (nos dois sentidos). */
export function connectionsOf(connections: Connection[], title: string): Connection[] {
  const key = nameKey(title)
  return connections.filter((connection) => nameKey(connection.from) === key || nameKey(connection.to) === key)
}

/** Atualiza conexões e cores quando uma nota é renomeada. */
export function renameInMap(data: MapFile, oldTitle: string, newTitle: string): MapFile {
  const key = nameKey(oldTitle)
  const rename = (title: string) => (nameKey(title) === key ? newTitle : title)
  const colors: Record<string, PaletteColor> = {}
  for (const [title, color] of Object.entries(data.colors)) colors[rename(title)] = color
  const postits: Record<string, PostitSize> = {}
  for (const [title, size] of Object.entries(data.postits)) postits[rename(title)] = size
  return {
    ...data,
    connections: data.connections.map((connection) => ({ from: rename(connection.from), to: rename(connection.to) })),
    colors,
    postits,
  }
}

/** Remove uma nota do mapa e devolve o que foi removido (para poder desfazer). */
export function removeFromMap(
  data: MapFile,
  title: string,
): { data: MapFile; connections: Connection[]; color: PaletteColor | null; postit: PostitSize | null } {
  const key = nameKey(title)
  const removed = connectionsOf(data.connections, title)
  const colors: Record<string, PaletteColor> = {}
  let color: PaletteColor | null = null
  for (const [name, value] of Object.entries(data.colors)) {
    if (nameKey(name) === key) color = value
    else colors[name] = value
  }
  const postit = postitOf(data, title)
  const rest = withPostit(data, title, null)
  return { data: { ...rest, connections: data.connections.filter((c) => !removed.includes(c)), colors }, connections: removed, color, postit }
}

export function colorOf(data: MapFile, title: string): PaletteColor | null {
  const key = nameKey(title)
  for (const [name, color] of Object.entries(data.colors)) if (nameKey(name) === key) return color
  return null
}
