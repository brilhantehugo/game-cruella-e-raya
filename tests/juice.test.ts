import { describe, it, expect } from 'vitest'
import { stretchJump, squashLand, PLAYER_BASE_SCALE } from '../src/entities/juice'

// Sprite falso: registra a deformação instantânea aplicada e o alvo do tween.
function makeFakeSprite() {
  const calls: Array<[number, number]> = []
  let tweenCfg: Record<string, unknown> | undefined
  const sprite = {
    scaleX: PLAYER_BASE_SCALE,
    scaleY: PLAYER_BASE_SCALE,
    setScale(x: number, y: number) {
      calls.push([x, y])
      this.scaleX = x
      this.scaleY = y
      return this
    },
    scene: {
      tweens: {
        add(cfg: Record<string, unknown>) {
          tweenCfg = cfg
          return { stop() {} }
        },
      },
    },
  }
  return { sprite, calls, getTween: () => tweenCfg }
}

describe('squash & stretch', () => {
  it('stretchJump estica no Y e afina no X, voltando à escala base', () => {
    const { sprite, calls, getTween } = makeFakeSprite()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    stretchJump(sprite as any)
    const [x, y] = calls[0]
    expect(x).toBeLessThan(PLAYER_BASE_SCALE)
    expect(y).toBeGreaterThan(PLAYER_BASE_SCALE)
    const cfg = getTween()!
    expect(cfg.scaleX).toBe(PLAYER_BASE_SCALE)
    expect(cfg.scaleY).toBe(PLAYER_BASE_SCALE)
  })

  it('squashLand achata no Y e alarga no X, voltando à escala base', () => {
    const { sprite, calls, getTween } = makeFakeSprite()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    squashLand(sprite as any)
    const [x, y] = calls[0]
    expect(x).toBeGreaterThan(PLAYER_BASE_SCALE)
    expect(y).toBeLessThan(PLAYER_BASE_SCALE)
    const cfg = getTween()!
    expect(cfg.scaleX).toBe(PLAYER_BASE_SCALE)
    expect(cfg.scaleY).toBe(PLAYER_BASE_SCALE)
  })

  it('cancela deformação anterior antes de iniciar outra', () => {
    const { sprite } = makeFakeSprite()
    let stops = 0
    // primeiro tween com stop rastreável
    sprite.scene.tweens.add = () => ({ stop() { stops++ } })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    stretchJump(sprite as any)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    squashLand(sprite as any)
    expect(stops).toBe(1)
  })
})
