import { describe, it, expect } from 'vitest'
import { nextComboCount, comboMultiplier, comboExpired, COMBO_WINDOW_MS, FRENZY_COMBO } from '../src/systems/combo'

describe('nextComboCount', () => {
  it('incrementa quando o abate vem dentro da janela', () => {
    expect(nextComboCount(2, 1000, 1000 + COMBO_WINDOW_MS)).toBe(3) // exatamente na borda
    expect(nextComboCount(4, 1000, 2000)).toBe(5)
  })
  it('reinicia em 1 quando a janela expirou', () => {
    expect(nextComboCount(5, 1000, 1000 + COMBO_WINDOW_MS + 1)).toBe(1)
  })
  it('começa em 1 quando não havia combo', () => {
    expect(nextComboCount(0, 0, 5000)).toBe(1)
  })
})

describe('comboMultiplier', () => {
  it('escala por tiers com cap em ×4', () => {
    expect(comboMultiplier(1)).toBe(1)
    expect(comboMultiplier(2)).toBe(1)
    expect(comboMultiplier(3)).toBe(2)
    expect(comboMultiplier(5)).toBe(3)
    expect(comboMultiplier(FRENZY_COMBO)).toBe(4)
    expect(comboMultiplier(20)).toBe(4)
  })
})

describe('comboExpired', () => {
  it('expira só quando há combo e a janela passou', () => {
    expect(comboExpired(0, 0, 999999)).toBe(false)            // sem combo
    expect(comboExpired(3, 1000, 1000 + COMBO_WINDOW_MS)).toBe(false) // na borda
    expect(comboExpired(3, 1000, 1000 + COMBO_WINDOW_MS + 1)).toBe(true)
  })
})
