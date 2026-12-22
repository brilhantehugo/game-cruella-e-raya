import { describe, it, expect } from 'vitest'
import { abilityCardsFor, RAYA_ABILITIES, CRUELLA_ABILITIES } from '../src/data/characterAbilities'

describe('abilityCardsFor', () => {
  it('retorna a lista da Raya (3 cards)', () => {
    expect(abilityCardsFor('raya')).toBe(RAYA_ABILITIES)
    expect(abilityCardsFor('raya')).toHaveLength(3)
  })

  it('retorna a lista da Cruella (3 cards)', () => {
    expect(abilityCardsFor('cruella')).toBe(CRUELLA_ABILITIES)
    expect(abilityCardsFor('cruella')).toHaveLength(3)
  })

  it('todo card tem slot, name e animKey preenchidos', () => {
    for (const c of [...RAYA_ABILITIES, ...CRUELLA_ABILITIES]) {
      expect(c.slot).toBeTruthy()
      expect(c.name).toBeTruthy()
      expect(c.animKey).toBeTruthy()
    }
  })

  it('o último card de cada cachorra é o Especial', () => {
    expect(RAYA_ABILITIES[RAYA_ABILITIES.length - 1].slot).toBe('Especial')
    expect(CRUELLA_ABILITIES[CRUELLA_ABILITIES.length - 1].slot).toBe('Especial')
  })
})
