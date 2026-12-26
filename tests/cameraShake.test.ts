import { describe, it, expect } from 'vitest'
import { shouldShake } from '../src/fx/cameraShake'

describe('shouldShake', () => {
  it('permite shake quando movimento normal', () => {
    expect(shouldShake(false)).toBe(true)
  })
  it('bloqueia shake quando reduzir movimento ativo', () => {
    expect(shouldShake(true)).toBe(false)
  })
  it('bloqueia shake quando o toggle de screen shake está desligado', () => {
    expect(shouldShake(false, false)).toBe(false)
  })
  it('permite shake quando ambos os controles liberam', () => {
    expect(shouldShake(false, true)).toBe(true)
  })
  it('reduzir movimento vence o toggle de screen shake', () => {
    expect(shouldShake(true, true)).toBe(false)
  })
})
