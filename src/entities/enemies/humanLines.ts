export type HumanLineType = 'hugo' | 'hannah' | 'zelador' | 'morador' | 'porteiro' | 'seguranca'
export type DogName = 'Raya' | 'Cruella'

/** Tipos de casa: chamam a cachorra pelo nome. */
export const HOME_TYPES: ReadonlySet<string> = new Set(['hugo', 'hannah'])

const POOLS: Record<HumanLineType, readonly string[]> = {
  hugo: [
    '{nome}, quieta aí!',
    'Cadê você indo, {nome}?',
    '{nome}, não é hora de brincar!',
    '{nome}, volta pra casa!',
    'Minha cachorra! {nome}, para!',
    'Não corre, {nome}!',
  ],
  hannah: ['{nome}! Volta já aqui!', 'Ai, {nome}, de novo não!', 'Fica no corredor, {nome}!'],
  zelador: ['Fora daqui, vira-lata!', 'Cachorro no prédio?! Xô!', 'Sai da minha área!'],
  morador: ['Ei! Um cachorro solto!', 'De onde saiu esse bicho?', 'Um cão aqui?!'],
  porteiro: ['Cachorro não entra aqui!', 'Ô, animal, volta!', 'Área restrita!'],
  seguranca: ['Parado aí, cachorro!', 'Peguei você!', 'Segura esse cão!'],
}

function hasPool(type: string): type is HumanLineType {
  return Object.prototype.hasOwnProperty.call(POOLS, type)
}

export function pickHumanLine(
  type: string,
  dogName: DogName,
  rng: () => number = Math.random,
): string | null {
  if (!hasPool(type)) return null
  const pool = POOLS[type]
  const template = pool[Math.floor(rng() * pool.length)]
  return HOME_TYPES.has(type) ? template.split('{nome}').join(dogName) : template
}

export function canSpeak(lastSpokenAt: number | null, now: number, cooldownMs = 6000): boolean {
  return lastSpokenAt === null || now - lastSpokenAt >= cooldownMs
}
