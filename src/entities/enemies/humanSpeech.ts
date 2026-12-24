// Helper de fala dos humanos: gerencia o balão (sorteio + cooldown + follow + cleanup).
// Composto por HumanEnemy (com cone/DETECT) e DonoNervoso (perseguidor sem cone),
// para que ambos reutilizem a mesma lógica de balão sem duplicação.
import Phaser from 'phaser'
import { SpeechBubble } from '../../ui/SpeechBubble'
import { pickHumanLine, canSpeak, type HumanLineType, type DogName } from './humanLines'
import { gameState } from '../../GameState'

const BUBBLE_OFFSET_Y = 44  // o balão fica acima da cabeça

export class HumanSpeech {
  private _bubble: SpeechBubble | null = null
  private _lastSpokenAt: number | null = null

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly lineType: HumanLineType,
  ) {}

  /** Tenta falar na posição (x, y) do humano: respeita cooldown e o pool do tipo. */
  trySpeak(x: number, y: number): void {
    const now = this.scene.time.now
    if (!canSpeak(this._lastSpokenAt, now)) return
    const name: DogName = gameState.activeDog === 'cruella' ? 'Cruella' : 'Raya'
    const line = pickHumanLine(this.lineType, name)
    if (!line) return  // tipo sem pool → sem balão (fallback seguro)
    if (this._bubble?.active) this._bubble.destroy()
    this._bubble = new SpeechBubble(this.scene, x, y - BUBBLE_OFFSET_Y, line)
    this._lastSpokenAt = now
  }

  /** Mantém o balão seguindo o X do humano enquanto visível. Chamar a cada frame. */
  follow(x: number): void {
    if (this._bubble?.active) this._bubble.follow(x)
  }

  /** Destrói o balão ativo (chamar no destroy do humano). */
  destroy(): void {
    if (this._bubble?.active) this._bubble.destroy()
    this._bubble = null
  }
}
