// Lógica pura de cores/escala do Button por estado (spec §5.4). Sem Phaser.
// `fill`/`stroke` = 0xRRGGBB (Graphics); `text` = '#rrggbb' (estilos de Text).
import { COLORS } from './theme'

export type ButtonVariant = 'primary' | 'secondary' | 'text'
export type ButtonVisualState = 'idle' | 'hover' | 'press' | 'disabled'
export interface ButtonColors { fill: number | null; stroke: number | null; text: string }

const PRIMARY_TEXT = '#2a2306' // texto escuro sobre o dourado

const PALETTE: Record<ButtonVariant, Record<ButtonVisualState, ButtonColors>> = {
  primary: {
    idle:     { fill: 0xffd700, stroke: null, text: PRIMARY_TEXT },
    hover:    { fill: 0xffe866, stroke: null, text: PRIMARY_TEXT }, // dourado mais claro
    press:    { fill: 0xffe866, stroke: null, text: PRIMARY_TEXT }, // a escala dá o feedback
    disabled: { fill: 0x6b6440, stroke: null, text: COLORS.textLo }, // dourado apagado
  },
  secondary: {
    idle:     { fill: 0x20203c, stroke: 0x3a3a5c, text: COLORS.textMid }, // card ardósia
    hover:    { fill: 0x2c2c50, stroke: COLORS.panelStroke, text: COLORS.textHi },
    press:    { fill: 0x26264a, stroke: COLORS.panelStroke, text: COLORS.textHi },
    disabled: { fill: 0x161628, stroke: 0x2a2a3e, text: COLORS.textFaint },
  },
  text: {
    idle:     { fill: null, stroke: null, text: COLORS.link },
    hover:    { fill: null, stroke: null, text: '#bfe4ff' }, // link mais claro
    press:    { fill: null, stroke: null, text: '#bfe4ff' },
    disabled: { fill: null, stroke: null, text: COLORS.textFaint },
  },
}

const SCALE: Record<ButtonVisualState, number> = {
  idle: 1, hover: 1.04, press: 0.97, disabled: 1,
}

export function buttonColors(variant: ButtonVariant, state: ButtonVisualState): ButtonColors {
  return { ...PALETTE[variant][state] }
}

export function buttonScale(state: ButtonVisualState): number {
  return SCALE[state]
}
