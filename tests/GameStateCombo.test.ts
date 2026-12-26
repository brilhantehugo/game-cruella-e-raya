import { describe, it, expect, beforeEach } from 'vitest'
import { GameState } from '../src/GameState'
import { COMBO_WINDOW_MS, FRENZY_COMBO, FRENZY_DURATION_MS } from '../src/systems/combo'

describe('GameState combo', () => {
  let s: GameState
  beforeEach(() => { s = new GameState() })

  it('registerKill incrementa dentro da janela e devolve multiplicador', () => {
    expect(s.registerKill(1000)).toMatchObject({ count: 1, multiplier: 1 })
    expect(s.registerKill(2000)).toMatchObject({ count: 2, multiplier: 1 })
    expect(s.registerKill(3000)).toMatchObject({ count: 3, multiplier: 2 })
  })

  it('reinicia o combo quando o abate vem após a janela', () => {
    s.registerKill(1000)
    s.registerKill(2000)
    const r = s.registerKill(2000 + COMBO_WINDOW_MS + 1)
    expect(r.count).toBe(1)
  })

  it('dispara o Modo Frenesi ao atingir o combo limiar', () => {
    let last = { count: 0, multiplier: 0, frenzyStarted: false }
    for (let i = 0; i < FRENZY_COMBO; i++) last = s.registerKill(1000 + i * 100)
    expect(last.count).toBe(FRENZY_COMBO)
    expect(last.frenzyStarted).toBe(true)
    const now = 1000 + (FRENZY_COMBO - 1) * 100
    expect(s.isFrenzy(now)).toBe(true)
    expect(s.isFrenzy(now + FRENZY_DURATION_MS + 1)).toBe(false)
  })

  it('frenzyStarted dispara só na transição (não a cada abate acima do limiar)', () => {
    let r = { frenzyStarted: false }
    for (let i = 0; i < FRENZY_COMBO; i++) r = s.registerKill(1000 + i * 100)
    expect(r.frenzyStarted).toBe(true)
    const after = s.registerKill(1000 + FRENZY_COMBO * 100)
    expect(after.frenzyStarted).toBe(false)   // já estava em frenesi
    expect(after.count).toBe(FRENZY_COMBO + 1)
  })

  it('clearComboIfExpired zera só após a janela', () => {
    s.registerKill(1000)
    expect(s.clearComboIfExpired(1000 + COMBO_WINDOW_MS)).toBe(false)
    expect(s.comboCount).toBe(1)
    expect(s.clearComboIfExpired(1000 + COMBO_WINDOW_MS + 1)).toBe(true)
    expect(s.comboCount).toBe(0)
  })

  it('resetCombo e resetLevel zeram o combo', () => {
    s.registerKill(1000); s.registerKill(1100)
    s.resetCombo()
    expect(s.comboCount).toBe(0)
    expect(s.frenzyUntil).toBe(0)

    s.registerKill(2000)
    s.resetLevel()
    expect(s.comboCount).toBe(0)
  })
})
