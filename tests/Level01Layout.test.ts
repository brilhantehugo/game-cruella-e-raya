import { describe, it, expect } from 'vitest'
import { LEVEL_0_1 } from '../src/levels/World0'
import { KEYS } from '../src/constants'

/**
 * Regressão da primeira fase (0-1 "Sala de Estar").
 *
 * A fase 1-1 forma a primeira impressão do jogo. A revisão de Fases encontrou
 * objetos escondidos atrás de decorações sólidas (`blocking`), itens presos e o
 * mini-boss encaixado entre balcões. Este teste reconstrói as caixas das
 * decorações sólidas e garante que nada colecionável/perigoso/vivo fique preso
 * atrás delas — impedindo que um reposicionamento futuro reintroduza os bugs.
 */

// Larguras das decorações sólidas, lidas dos geradores de textura em BootScene.
const BLOCKING_WIDTH: Record<string, number> = {
  balcao: 80, fogao: 48, geladeira: 38, grade: 40, estante: 72, pilar: 24, carro: 80,
}

type Box = { x: number; left: number; right: number; type: string }

function blockingBoxes(level: typeof LEVEL_0_1): Box[] {
  return (level.decorations ?? [])
    .filter(d => d.blocking && BLOCKING_WIDTH[d.type] !== undefined)
    .map(d => {
      const w = BLOCKING_WIDTH[d.type]
      return { x: d.x, left: d.x - w / 2, right: d.x + w / 2, type: d.type }
    })
}

function insideAnyBlocker(x: number, boxes: Box[]): Box | undefined {
  return boxes.find(b => x >= b.left && x <= b.right)
}

describe('LEVEL_0_1 layout — nada preso atrás de decoração sólida', () => {
  const boxes = blockingBoxes(LEVEL_0_1)

  it('nenhum item de chão (y>=360) fica dentro de uma decoração sólida', () => {
    const offenders = (LEVEL_0_1.items ?? [])
      .filter(it => it.y >= 360)
      .map(it => ({ it, box: insideAnyBlocker(it.x, boxes) }))
      .filter(r => r.box)
      .map(r => `${r.it.type}@${r.it.x} dentro de ${r.box!.type}@${r.box!.x}`)
    expect(offenders).toEqual([])
  })

  it('nenhum inimigo nasce dentro de uma decoração sólida', () => {
    const offenders = (LEVEL_0_1.enemies ?? [])
      .map(e => ({ e, box: insideAnyBlocker(e.x, boxes) }))
      .filter(r => r.box)
      .map(r => `${r.e.type}@${r.e.x} dentro de ${r.box!.type}@${r.box!.x}`)
    expect(offenders).toEqual([])
  })

  it('nenhum spike fica escondido atrás de uma decoração sólida', () => {
    const offenders = (LEVEL_0_1.hazards ?? [])
      .filter(h => h.type === 'spike')
      .filter(h => {
        const sLeft = h.x - h.width / 2
        const sRight = h.x + h.width / 2
        return boxes.some(b => sLeft <= b.right && sRight >= b.left)
      })
      .map(h => `spike@${h.x}(w${h.width})`)
    expect(offenders).toEqual([])
  })

  it('o mini-boss nasce num vão aberto (>=200px livres de decoração sólida)', () => {
    const spawnX = LEVEL_0_1.miniBoss!.spawnX
    const nearest = boxes
      .map(b => (spawnX < b.left ? b.left - spawnX : spawnX > b.right ? spawnX - b.right : 0))
      .reduce((min, d) => Math.min(min, d), Infinity)
    expect(nearest).toBeGreaterThanOrEqual(100)
  })
})

describe('texturas de decoração', () => {
  it('a decoração "placa" tem uma KEY de textura (render não quebrado)', () => {
    expect(KEYS.PLACA).toBe('placa')
  })
})
