import { describe, it, expect } from 'vitest'
import { sliderValueFromX } from '../src/ui/slider'

describe('sliderValueFromX', () => {
  const X0 = 100, W = 200

  it('mapeia o início do trilho para 0 e o fim para 1', () => {
    expect(sliderValueFromX(100, X0, W)).toBe(0)
    expect(sliderValueFromX(300, X0, W)).toBe(1)
  })

  it('interpola linearmente no meio', () => {
    expect(sliderValueFromX(200, X0, W)).toBeCloseTo(0.5)
    expect(sliderValueFromX(150, X0, W)).toBeCloseTo(0.25)
  })

  it('clampa fora dos limites', () => {
    expect(sliderValueFromX(50, X0, W)).toBe(0)
    expect(sliderValueFromX(400, X0, W)).toBe(1)
  })

  it('retorna 0 para largura inválida', () => {
    expect(sliderValueFromX(150, X0, 0)).toBe(0)
  })
})
