// Paleta central do jogo (spec §5.2).
// Chaves `*Text` e demais strings = '#rrggbb' (para estilos de Text);
// chaves number = 0xRRGGBB (para fills de Graphics).
export const COLORS = {
  // Marca
  raya: 0xff6b6b, rayaText: '#ff6b6b',
  cruella: 0x6b6bff, cruellaText: '#6b6bff',
  // Superfícies
  bg: '#1a1a2e', bgDark: '#0a0a1a', bgDanger: '#1a0000', bgWin: '#001a00',
  panel: 0x12122a, panelStroke: 0x33aa55,
  slot: 0x16213e, slotActive: 0x1a3a5a, slotEmpty: 0x0d1420,
  // Texto
  textHi: '#ffffff', textMid: '#cccccc', textLo: '#888899', textFaint: '#555566',
  // Acentos / estado
  gold: '#ffd700', silver: '#c0d8f0', bronze: '#e0a060',
  success: '#44ff88', warning: '#f97316', danger: '#ef4444',
  accent: '#ffdd88', link: '#88ccff',
} as const
