import type { DogType } from '../GameState'

/** Efeito visual extra do card Especial no preview. */
export type AbilitySpecialFx = 'swapFlash' | 'aura'

export interface AbilityCard {
  /** Rótulo do slot: 'Habilidade 1' | 'Habilidade 2' | 'Especial'. */
  slot: string
  name: string
  desc: string
  /** Atributos curtos (tecla, cooldown, efeito) para o rodapé do card. */
  attrs: string[]
  /** Animação existente tocada no preview (ver dogAnimations). */
  animKey: string
  /** Efeito extra do Especial, quando houver. */
  special?: AbilitySpecialFx
}

export const RAYA_ABILITIES: AbilityCard[] = [
  {
    slot: 'Habilidade 1', name: 'Pulo duplo',
    desc: 'Segundo pulo no ar para alcançar plataformas altas.',
    attrs: ['Espaço ×2'], animKey: 'raya-jump',
  },
  {
    slot: 'Habilidade 2', name: 'Dash',
    desc: 'Investida horizontal reta que atravessa e fere inimigos (+50 pts).',
    attrs: ['Shift', 'CD 0,8s'], animKey: 'raya-run',
  },
  {
    slot: 'Especial', name: 'Combo dash → troca',
    desc: 'Após o dash, trocar (Tab) em 600ms dá impulso automático à Cruella.',
    attrs: ['Shift → Tab', 'Impulso'], animKey: 'raya-run', special: 'swapFlash',
  },
]

export const CRUELLA_ABILITIES: AbilityCard[] = [
  {
    slot: 'Habilidade 1', name: 'Pulo',
    desc: 'Salto simples para desviar e subir obstáculos.',
    attrs: ['Espaço'], animKey: 'cruella-jump',
  },
  {
    slot: 'Habilidade 2', name: 'Latido',
    desc: 'Atordoa inimigos num raio próximo por 500ms.',
    attrs: ['Shift', 'CD 1,5s'], animKey: 'cruella-bark',
  },
  {
    slot: 'Especial', name: 'Intimidação',
    desc: 'Inimigos próximos fogem quando ela está presente.',
    attrs: ['Passiva'], animKey: 'cruella-idle', special: 'aura',
  },
]

/** Lista de habilidades-assinatura da cachorra, para a tela de Habilidades. */
export function abilityCardsFor(dog: DogType): AbilityCard[] {
  return dog === 'raya' ? RAYA_ABILITIES : CRUELLA_ABILITIES
}
