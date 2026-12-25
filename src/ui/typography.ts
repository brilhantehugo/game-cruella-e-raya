import type Phaser from 'phaser'

// Escala de tipos do jogo (spec §5.3). Fonte única: Pixelify Sans.
export const FONTS = { main: '"Pixelify Sans", sans-serif' }

// Peso 'normal' (400) em vez de 'bold': no Pixelify Sans o bold fecha a abertura
// do "C" nos tamanhos de UI (lia-se ORUELLA / Oonquistas). A hierarquia vem do
// tamanho e da cor, não do peso.
// `letterSpacing` desativa a ligadura "fi" (Perfil→PerAl, Configurações→ConAgurações)
// e deixa o traço pixel mais nítido. Só em title/button: aplicado a `body`/`small`
// ele quebra emojis multi-codepoint (🦴/🐾 viram tofu).
export const TYPE = {
  title:  { fontFamily: FONTS.main, fontSize: '44px', fontStyle: 'normal', letterSpacing: 2 },
  h1:     { fontFamily: FONTS.main, fontSize: '28px', fontStyle: 'normal' },
  h2:     { fontFamily: FONTS.main, fontSize: '20px', fontStyle: 'normal' },
  body:   { fontFamily: FONTS.main, fontSize: '16px' },
  small:  { fontFamily: FONTS.main, fontSize: '13px' },
  button: { fontFamily: FONTS.main, fontSize: '18px', fontStyle: 'normal', letterSpacing: 1 },
} as const

// Mescla `overrides` sobre `base` em um objeto novo (não muta `base`).
export function textStyle(
  base: Phaser.Types.GameObjects.Text.TextStyle,
  overrides: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return { ...base, ...overrides }
}
