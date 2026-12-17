// Store do Mapa Mental com um "disco" falso na memória.
import { beforeAll, describe, expect, it } from 'vitest'

const files = new Map<string, string>([
  ['mindmap/Principal/Laranja.md', 'texto'],
  ['mindmap/Principal/Sem cor.md', ''],
  ['mindmap/Principal/mapa.json', JSON.stringify({ connections: [], colors: { Laranja: 'orange' } })],
])
const entry = (path: string, content: string) => ({ path, name: path.split('/').pop()!, size: content.length, mtimeMs: Date.now() })
const api = {
  files: {
    list: async (dir: string, options: { recursive?: boolean; extensions?: string[] } = {}) =>
      [...files]
        .filter(([path]) => path.startsWith(`${dir}/`) && (options.recursive || !path.slice(dir.length + 1).includes('/')))
        .filter(([path]) => !options.extensions || options.extensions.some((ext) => path.endsWith(ext)))
        .map(([path, content]) => ({ ...entry(path, content), content })),
    read: async (path: string) => files.get(path) ?? null,
    write: async (path: string, content: string) => {
      files.set(path, content)
      return entry(path, content)
    },
    rename: async (from: string, to: string) => {
      const content = files.get(from)
      if (content === undefined) throw new Error('[ENOENT] não existe')
      files.delete(from)
      files.set(to, content)
    },
    exists: async (path: string) => files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`)),
    trash: async (path: string) => void files.delete(path),
    reveal: () => undefined,
  },
}
;(globalThis as unknown as { window: unknown }).window = { fourNotes: api }

type Store = ReturnType<(typeof import('~/stores/mindmap'))['useMindmapStore']>
let mindmap: Store

beforeAll(async () => {
  mindmap = (await import('~/stores/mindmap')).useMindmapStore()
  await mindmap.load()
})

describe('herança de cor', () => {
  it('nota criada a partir de outra herda a cor dela', async () => {
    const note = await mindmap.createNote('Filha', { linkFrom: 'Laranja.md', open: false })
    expect(note).toBeTruthy()
    expect(mindmap.noteColor('Filha.md')).toBe('orange')
    await mindmap.flushAll()
    expect(JSON.parse(files.get('mindmap/Principal/mapa.json')!).colors).toMatchObject({ Laranja: 'orange', Filha: 'orange' })
  })

  it('vale para qualquer cor e para a nota de origem sem cor', async () => {
    mindmap.setColor('Sem cor.md', 'teal')
    await mindmap.createNote('Azulada', { linkFrom: 'Sem cor.md', open: false })
    expect(mindmap.noteColor('Azulada.md')).toBe('teal')
    mindmap.setColor('Sem cor.md', null)
    await mindmap.createNote('Neta', { linkFrom: 'Sem cor.md', open: false })
    expect(mindmap.noteColor('Neta.md')).toBeNull()
  })

  it('nota criada sem origem fica sem cor', async () => {
    await mindmap.createNote('Solta', { open: false })
    expect(mindmap.noteColor('Solta.md')).toBeNull()
  })
})
