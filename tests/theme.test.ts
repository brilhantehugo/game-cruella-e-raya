import { describe, it, expect } from 'vitest'
import { COLORS } from '../src/ui/theme'

describe('COLORS', () => {
  it('tem os tokens de marca, superfície, texto e acento', () => {
    expect(COLORS.raya).toBe(0xff6b6b)
    expect(COLORS.rayaText).toBe('#ff6b6b')
    expect(COLORS.cruella).toBe(0x6b6bff)
    expect(COLORS.bg).toBe('#1a1a2e')
    expect(COLORS.gold).toBe('#ffd700')
    expect(COLORS.panelStroke).toBe(0x33aa55)
    expect(COLORS.danger).toBe('#ef4444')
    expect(COLORS.textHi).toBe('#ffffff')
  })
  it('strings de cor são #rrggbb válidas', () => {
    const strings = Object.values(COLORS).filter(v => typeof v === 'string') as string[]
    expect(strings.length).toBeGreaterThan(0)
    for (const s of strings) expect(s).toMatch(/^#[0-9a-f]{6}$/)
  })
})
