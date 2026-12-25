import Phaser from 'phaser'
import { FONTS } from './typography'

// Torna a Pixelify Sans a fonte PADRÃO de todo texto do jogo.
//
// Por quê: o padrão do Phaser é 'Courier' (monospace), e a maioria das telas
// cria `this.add.text(...)` sem `fontFamily`. Isso deixava o menu em Pixelify e
// todas as outras telas em Courier — o visual "antigo". Em vez de editar ~100
// chamadas de texto (e esquecer algumas), interceptamos a inicialização do
// estilo e injetamos a família quando ela não foi especificada.
//
// Só afeta a criação (setDefaults = true). Estilos que definem `fontFamily`
// explicitamente (ex.: o cronômetro do HUD em 'monospace') ou `font` como string
// são preservados. Atualizações parciais posteriores (setColor, setFontSize…)
// chamam setStyle sem setDefaults e não são tocadas.
let applied = false

export function installDefaultFont(): void {
  if (applied) return
  applied = true

  const proto = Phaser.GameObjects.TextStyle.prototype as unknown as {
    setStyle: (style: Record<string, unknown> | undefined, updateText?: boolean, setDefaults?: boolean) => unknown
  }
  const original = proto.setStyle

  proto.setStyle = function (style, updateText, setDefaults) {
    if (setDefaults) {
      const hasFamily =
        !!style && (style.fontFamily !== undefined || typeof style.font === 'string')
      if (!hasFamily) {
        style = { ...(style ?? {}), fontFamily: FONTS.main }
      }
    }
    return original.call(this, style, updateText, setDefaults)
  }
}
