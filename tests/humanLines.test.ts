import { describe, it, expect } from 'vitest'
import { pickHumanLine } from '../src/entities/enemies/humanLines'
import { canSpeak } from '../src/entities/enemies/humanLines'

describe('pickHumanLine', () => {
  const first = () => 0 // rng that always picks index 0

  it('tipo de casa substitui {nome} pela cachorra ativa', () => {
    const line = pickHumanLine('hugo', 'Cruella', first)
    expect(line).not.toBeNull()
    expect(line).not.toContain('{nome}')
    expect(line).toContain('Cruella')
  })

  it('dono (de casa) chama a cachorra pelo nome', () => {
    const line = pickHumanLine('dono', 'Raya', first)
    expect(line).not.toBeNull()
    expect(line).not.toContain('{nome}')
    expect(line).toContain('Raya')
  })

  it('tipo estranho nunca contém o nome da cachorra', () => {
    const line = pickHumanLine('zelador', 'Raya', first)
    expect(line).not.toBeNull()
    expect(line).not.toContain('Raya')
    expect(line).not.toContain('{nome}')
  })

  it('tipo sem pool retorna null', () => {
    expect(pickHumanLine('gato', 'Raya', first)).toBeNull()
    expect(pickHumanLine('aspirador', 'Raya', first)).toBeNull()
  })

  it('sorteia dentro do pool do tipo (rng determinístico)', () => {
    const a = pickHumanLine('seguranca', 'Raya', () => 0)
    const b = pickHumanLine('seguranca', 'Raya', () => 0.99)
    expect(a).not.toBeNull()
    expect(b).not.toBeNull()
    expect(a).not.toEqual(b)
  })
})

describe('canSpeak', () => {
  it('fala quando nunca falou', () => {
    expect(canSpeak(null, 1000)).toBe(true)
  })
  it('bloqueia dentro do cooldown', () => {
    expect(canSpeak(1000, 1000 + 5999)).toBe(false)
  })
  it('libera ao fim do cooldown', () => {
    expect(canSpeak(1000, 1000 + 6000)).toBe(true)
  })
})
