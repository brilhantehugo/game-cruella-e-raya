import { describe, it, expect, beforeEach } from 'vitest'
import { AchievementManager } from '../src/achievements/AchievementManager'

// Mock localStorage para ambiente Node
const storage: Record<string, string> = {}
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => storage[k] ?? null,
    setItem: (k: string, v: string) => { storage[k] = v },
    removeItem: (k: string) => { delete storage[k] },
    clear: () => { Object.keys(storage).forEach(k => delete storage[k]) },
  },
  writable: true,
})

describe('conquistas de combo', () => {
  beforeEach(() => { Object.keys(storage).forEach(k => delete storage[k]) })

  it('desbloqueia combo_5 ao atingir combo ×5', () => {
    const unlocked: string[] = []
    const am = new AchievementManager(def => unlocked.push(def.id), 'p1')
    am.notify('combo_milestone', { combo: 5 })
    expect(am.isUnlocked('combo_5')).toBe(true)
    expect(am.isUnlocked('combo_frenzy')).toBe(false)
    expect(unlocked).toContain('combo_5')
  })

  it('desbloqueia combo_frenzy (e combo_5) ao atingir combo ×8', () => {
    const am = new AchievementManager(() => {}, 'p2')
    am.notify('combo_milestone', { combo: 8 })
    expect(am.isUnlocked('combo_5')).toBe(true)
    expect(am.isUnlocked('combo_frenzy')).toBe(true)
  })

  it('não desbloqueia nada abaixo de ×5', () => {
    const am = new AchievementManager(() => {}, 'p3')
    am.notify('combo_milestone', { combo: 4 })
    expect(am.isUnlocked('combo_5')).toBe(false)
  })
})
