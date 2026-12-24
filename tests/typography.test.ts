import { describe, it, expect } from 'vitest'
import { FONTS, TYPE, textStyle } from '../src/ui/typography'

describe('typography', () => {
  it('TYPE usa a família principal', () => {
    expect(TYPE.title.fontFamily).toBe(FONTS.main)
    expect(TYPE.button.fontFamily).toBe(FONTS.main)
    expect(TYPE.body.fontSize).toBe('16px')
  })
  it('textStyle mescla overrides preservando o token base', () => {
    const s = textStyle(TYPE.body, { color: '#ffffff' })
    expect(s.color).toBe('#ffffff')
    expect(s.fontFamily).toBe(FONTS.main)
    expect(s.fontSize).toBe('16px')
    // não muta o token
    expect((TYPE.body as Record<string, unknown>).color).toBeUndefined()
  })
})
