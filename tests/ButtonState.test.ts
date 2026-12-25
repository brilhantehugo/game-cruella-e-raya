import { describe, it, expect } from 'vitest'
import { buttonColors, buttonScale } from '../src/ui/ButtonState'
import { COLORS } from '../src/ui/theme'

describe('buttonColors', () => {
  it('primary idle = fill dourado, texto escuro', () => {
    const c = buttonColors('primary', 'idle')
    expect(c.fill).toBe(0xffd700)
    expect(c.text).toBe('#2a2306')
  })
  it('secondary idle = card com fill e contorno; hover acende borda verde', () => {
    expect(buttonColors('secondary', 'idle').fill).not.toBeNull()
    expect(buttonColors('secondary', 'hover').stroke).toBe(COLORS.panelStroke)
  })
  it('text variant = sem fill nem borda, cor de link', () => {
    const c = buttonColors('text', 'idle')
    expect(c.fill).toBeNull(); expect(c.stroke).toBeNull()
    expect(c.text).toBe(COLORS.link)
  })
})
describe('buttonScale', () => {
  it('hover cresce, press encolhe, idle/disabled neutro', () => {
    expect(buttonScale('idle')).toBe(1)
    expect(buttonScale('hover')).toBeGreaterThan(1)
    expect(buttonScale('press')).toBeLessThan(1)
    expect(buttonScale('disabled')).toBe(1)
  })
})
