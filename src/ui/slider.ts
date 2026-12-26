/**
 * Converte a posição X do ponteiro em um valor 0..1 ao longo de um trilho que
 * começa em `trackX0` e tem largura `trackW`. Clampa fora dos limites. Pura e
 * testável — isola a aritmética do slider da camada de input do Phaser.
 */
export function sliderValueFromX(pointerX: number, trackX0: number, trackW: number): number {
  if (trackW <= 0) return 0
  const t = (pointerX - trackX0) / trackW
  return Math.max(0, Math.min(1, t))
}
