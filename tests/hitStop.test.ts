import { describe, it, expect } from 'vitest'
import { hitStopDuration } from '../src/fx/hitStop'

describe('hitStopDuration', () => {
  it('retorna a duração base quando movimento normal', () => {
    expect(hitStopDuration(80, false)).toBe(80)
    expect(hitStopDuration(70, false)).toBe(70)
  })

  it('encurta (não elimina) o freeze ao reduzir movimento', () => {
    expect(hitStopDuration(80, true)).toBe(40)   // capado em 40
    expect(hitStopDuration(30, true)).toBe(30)   // já abaixo do cap
  })

  it('retorna 0 para base não-positiva', () => {
    expect(hitStopDuration(0, false)).toBe(0)
    expect(hitStopDuration(-10, true)).toBe(0)
  })
})
