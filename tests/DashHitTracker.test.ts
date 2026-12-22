import { describe, it, expect } from 'vitest'
import { DashHitTracker } from '../src/systems/DashHitTracker'

describe('DashHitTracker', () => {
  it('registra um alvo na primeira vez e recusa repetições no mesmo dash', () => {
    const t = new DashHitTracker()
    const enemyA = {}
    expect(t.register(enemyA)).toBe(true)   // primeiro contato: aplica dano
    expect(t.register(enemyA)).toBe(false)  // mesmo frame/overlap seguinte: ignora
    expect(t.register(enemyA)).toBe(false)
  })

  it('trata alvos distintos de forma independente', () => {
    const t = new DashHitTracker()
    const a = {}, b = {}
    expect(t.register(a)).toBe(true)
    expect(t.register(b)).toBe(true)   // outro inimigo no mesmo dash ainda é atingido 1×
    expect(t.register(a)).toBe(false)
    expect(t.register(b)).toBe(false)
  })

  it('reset() permite atingir o mesmo alvo num novo dash', () => {
    const t = new DashHitTracker()
    const a = {}
    expect(t.register(a)).toBe(true)
    expect(t.register(a)).toBe(false)
    t.reset()                          // novo dash começa
    expect(t.register(a)).toBe(true)   // pode atingir de novo
  })
})
