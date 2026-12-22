import type Phaser from 'phaser'

// Escala de tipos do jogo (spec §5.3). Fonte única: Pixelify Sans.
export const FONTS = { main: '"Pixelify Sans", sans-serif' }

export const TYPE = {
  title:  { fontFamily: FONTS.main, fontSize: '44px', fontStyle: 'bold' },
  h1:     { fontFamily: FONTS.main, fontSize: '28px', fontStyle: 'bold' },
  h2:     { fontFamily: FONTS.main, fontSize: '20px', fontStyle: 'bold' },
  body:   { fontFamily: FONTS.main, fontSize: '16px' },
  small:  { fontFamily: FONTS.main, fontSize: '13px' },
  button: { fontFamily: FONTS.main, fontSize: '18px', fontStyle: 'bold' },
} as const

// Mescla `overrides` sobre `base` em um objeto novo (não muta `base`).
export function textStyle(
  base: Phaser.Types.GameObjects.Text.TextStyle,
  overrides: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return { ...base, ...overrides }
}
