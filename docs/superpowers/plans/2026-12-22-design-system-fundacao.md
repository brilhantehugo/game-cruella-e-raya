# Design System — Fundação + Telas Primárias — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar ao jogo uma voz tipográfica (Pixelify Sans), paleta central, componente Button e transições de cena, e aplicar isso nas 5 telas primárias, para fechar o maior gap de "abaixo do mercado" na primeira impressão.

**Architecture:** Quatro módulos novos em `src/ui/` (theme, typography, Button + lógica de estado pura, SceneTransition) carregam a fonte via `FontFace` com gate no Boot; as 5 telas primárias migram de hex/texto cru para esses módulos. Lógica pura (paleta, escala de tipos, estados do botão) é testável em vitest; o desenho Phaser e o look das telas são verificados no navegador.

**Tech Stack:** Phaser 3, TypeScript, Vite, vitest. Canvas 800×450, `Scale.FIT`.

**Spec:** `docs/superpowers/specs/2026-12-22-design-system-fundacao-design.md`

## Global Constraints

- Canvas fixo **800×450**, `Scale.FIT` + `autoCenter`; `backgroundColor` do jogo = `#1a1a2e`.
- Assets estáticos em `public/` (referência sem a barra inicial, ex.: `'fonts/…'`).
- Fonte **local** (sem CDN em runtime); **sem FOUT** na primeira tela; se a fonte falhar, boot segue com fallback `sans-serif` (nunca travar).
- **Nenhum hex cru** nas 5 telas migradas — sempre `COLORS.*`.
- Fonte única `Pixelify Sans` (pesos 400/600/700); OFL.
- Gate de CI (typecheck + testes + build) deve passar em cada task.
- Padrão de commit do projeto; mensagem termina com `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.

## Review Focus

- **Falha/timeout no carregamento da fonte** (rede lenta, arquivo ausente): o Boot não pode travar; deve seguir com `sans-serif` após timeout. → Task 1 (step de verificação com timeout curto).
- **`reducedMotion` ligado**: tweens do Button e o fade do SceneTransition não podem animar (corte direto). → Tasks 5 e 6 (steps de verificação) + lógica consultando o mesmo flag de `cameraShake`.
- **Texto PT-BR com acentos estourando as caixas** em 800×450 após troca de fonte (Pixelify Sans é mais larga que a serifada default). → Tasks 7–11 (verificação visual por tela: nada cortado/transbordando).
- **Limpeza de listeners/teclas do Button ao reiniciar a cena** (vazamento → clique/tecla duplicando ação): `destroy()` do Button remove listeners, tweens e bindings de tecla. → Task 5 (step de implementação do `destroy` + verificação).
- **Mais de um `primary` por tela / ação dominante ausente**: Menu deve ter exatamente um Button `primary` ("JOGAR"). → Task 7 (verificação visual).

---

## Task 1: Carregamento de fonte com gate no Boot

**Files:**
- Create: `public/fonts/pixelify-sans-400.woff2`, `public/fonts/pixelify-sans-600.woff2`, `public/fonts/pixelify-sans-700.woff2`
- Modify: `index.html` (declarar `@font-face`), `src/scenes/BootScene.ts` (gate antes da transição)

**Interfaces:**
- Produces: a família CSS `"Pixelify Sans"` disponível (pesos 400/600/700) antes de qualquer cena de UI renderizar. Nenhuma API de código exportada.

- [ ] **Step 1: Baixar os woff2 do Google Fonts (latin + latin-ext)**

Obter os URLs woff2 via API CSS2 com User-Agent de navegador e baixar os 3 pesos:
```bash
mkdir -p public/fonts
for w in 400 600 700; do
  url=$(curl -s -H "User-Agent: Mozilla/5.0" \
    "https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@${w}&display=block" \
    | grep -oE "https://fonts.gstatic.com/[^)]+\.woff2" | head -1)
  curl -s -o "public/fonts/pixelify-sans-${w}.woff2" "$url"
done
ls -la public/fonts
```
Expected: 3 arquivos `.woff2` não-vazios. (Garantir o subset latin-ext para acentos PT-BR — já confirmado que a fonte cobre á/ã/ç/õ/ê.)

- [ ] **Step 2: Declarar `@font-face` em `index.html`**

Adicionar no `<head>` um `<style>` com três `@font-face` (`font-family:"Pixelify Sans"`, `font-weight:400|600|700`, `font-display:block`, `src:url('fonts/pixelify-sans-<w>.woff2') format('woff2')`).

- [ ] **Step 3: Gate de fonte no `BootScene.create()`**

Antes das chamadas `this.scene.start(KEYS.PROFILE_SELECT)` / `KEYS.MENU` (hoje ~linhas 1434–1436), aguardar as fontes e só então transicionar. Padrão:
```ts
private _startFirstScene(): void {
  const next = profileManager.getActive() ? KEYS.MENU : KEYS.PROFILE_SELECT
  this.scene.start(next)
}
```
No `create()`, substituir a transição direta por: carregar as 3 fontes com `Promise.race` entre `Promise.all([document.fonts.load('400 16px "Pixelify Sans"'), document.fonts.load('600 16px "Pixelify Sans"'), document.fonts.load('700 16px "Pixelify Sans"')])` e um timeout de **3000 ms**; em qualquer dos casos (sucesso, erro ou timeout) chamar `_startFirstScene()` exatamente uma vez. Em erro/timeout, `console.warn` e seguir (fallback `sans-serif`).

- [ ] **Step 4: Verificar no navegador — fonte carrega e não há FOUT**

Rodar `npm run dev`, abrir o preview, confirmar via `read_console_messages` sem erro de fonte e via `javascript_tool` que `document.fonts.check('700 16px "Pixelify Sans"') === true` antes do Menu aparecer. Screenshot do Menu mostrando a nova fonte.

- [ ] **Step 5: Verificar o fallback (timeout não trava o boot)**

Temporariamente apontar um `@font-face src` para um arquivo inexistente (ou reduzir o timeout para 50 ms via edição local), recarregar, confirmar que a primeira cena ainda aparece (com fonte fallback) e que há o `console.warn`. Reverter a alteração temporária.

- [ ] **Step 6: Typecheck + build + commit**

Run: `npm run typecheck && npm run build`
```bash
git add public/fonts index.html src/scenes/BootScene.ts
git commit -m "feat(ui): carregar Pixelify Sans com gate no Boot (sem FOUT, fallback seguro)"
```

---

## Task 2: `theme.ts` — paleta central

**Files:**
- Create: `src/ui/theme.ts`
- Test: `tests/theme.test.ts`

**Interfaces:**
- Produces: `export const COLORS` com os tokens abaixo. Chaves `*Text`/string = `'#rrggbb'` (para estilos de `Text`); chaves number = `0xRRGGBB` (para fills de `Graphics`).

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest'
import { COLORS } from '../src/ui/theme'

describe('COLORS', () => {
  it('tem os tokens de marca, superfície, texto e acento', () => {
    expect(COLORS.raya).toBe(0xff6b6b)
    expect(COLORS.rayaText).toBe('#ff6b6b')
    expect(COLORS.cruella).toBe(0x6b6bff)
    expect(COLORS.bg).toBe('#1a1a2e')
    expect(COLORS.gold).toBe('#ffd700')
    expect(COLORS.panelStroke).toBe(0x33aa55)
    expect(COLORS.danger).toBe('#ef4444')
    expect(COLORS.textHi).toBe('#ffffff')
  })
  it('strings de cor são #rrggbb válidas', () => {
    const strings = Object.values(COLORS).filter(v => typeof v === 'string') as string[]
    expect(strings.length).toBeGreaterThan(0)
    for (const s of strings) expect(s).toMatch(/^#[0-9a-f]{6}$/)
  })
})
```

- [ ] **Step 2: Rodar o teste e ver falhar**

Run: `npm test -- theme` → FAIL (módulo inexistente).

- [ ] **Step 3: Implementar `COLORS` em `src/ui/theme.ts`**

Criar `export const COLORS = { … } as const` com exatamente os tokens da seção 5.2 do spec (marca raya/cruella, superfícies bg/bgDark/bgDanger/bgWin/panel/panelStroke/slot/slotActive/slotEmpty, texto textHi/textMid/textLo/textFaint, acentos gold/silver/bronze/success/warning/danger/accent/link), nos formatos number/`#` indicados.

- [ ] **Step 4: Rodar o teste e ver passar**

Run: `npm test -- theme` → PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/theme.ts tests/theme.test.ts
git commit -m "feat(ui): paleta central theme.ts (COLORS)"
```

---

## Task 3: `typography.ts` — escala de tipos

**Files:**
- Create: `src/ui/typography.ts`
- Test: `tests/typography.test.ts`

**Interfaces:**
- Consumes: nada (independente de theme).
- Produces:
  - `export const FONTS = { main: '"Pixelify Sans", sans-serif' }`
  - `export const TYPE` com chaves `title|h1|h2|body|small|button`, cada uma `Phaser.Types.GameObjects.Text.TextStyle` (fontFamily=FONTS.main, fontSize/fontStyle da seção 5.3).
  - `export function textStyle(base, overrides?)` → mescla `overrides` sobre `base` sem perder `fontFamily`.

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest'
import { FONTS, TYPE, textStyle } from '../src/ui/typography'

describe('typography', () => {
  it('TYPE usa a família principal', () => {
    expect(TYPE.title.fontFamily).toBe(FONTS.main)
    expect(TYPE.button.fontFamily).toBe(FONTS.main)
    expect(TYPE.body.fontSize).toBe('16px')
  })
  it('textStyle mescla overrides preservando o token base', () => {
    const s = textStyle(TYPE.body, { color: '#ffffff' })
    expect(s.color).toBe('#ffffff')
    expect(s.fontFamily).toBe(FONTS.main)
    expect(s.fontSize).toBe('16px')
    expect(TYPE.body.color).toBeUndefined() // não muta o token
  })
})
```

- [ ] **Step 2: Rodar o teste e ver falhar**

Run: `npm test -- typography` → FAIL.

- [ ] **Step 3: Implementar `src/ui/typography.ts`**

`FONTS`, `TYPE` (valores da seção 5.3: title 44px bold, h1 28px bold, h2 20px bold, body 16px, small 13px, button 18px bold) e `textStyle(base, overrides = {}) => ({ ...base, ...overrides })`.

- [ ] **Step 4: Rodar o teste e ver passar**

Run: `npm test -- typography` → PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/typography.ts tests/typography.test.ts
git commit -m "feat(ui): escala de tipos typography.ts (TYPE, textStyle)"
```

---

## Task 4: `ButtonState.ts` — lógica pura de estado do botão

**Files:**
- Create: `src/ui/ButtonState.ts`
- Test: `tests/ButtonState.test.ts`

**Interfaces:**
- Consumes: `COLORS` (Task 2).
- Produces:
  - `export type ButtonVariant = 'primary' | 'secondary' | 'text'`
  - `export type ButtonVisualState = 'idle' | 'hover' | 'press' | 'disabled'`
  - `export interface ButtonColors { fill: number | null; stroke: number | null; text: string }`
  - `export function buttonColors(variant: ButtonVariant, state: ButtonVisualState): ButtonColors`
  - `export function buttonScale(state: ButtonVisualState): number`

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest'
import { buttonColors, buttonScale } from '../src/ui/ButtonState'
import { COLORS } from '../src/ui/theme'

describe('buttonColors', () => {
  it('primary idle = fill dourado, texto escuro', () => {
    const c = buttonColors('primary', 'idle')
    expect(c.fill).toBe(0xffd700)
    expect(c.text).toBe('#2a2306')
  })
  it('secondary idle = sem fill, contorno; hover acende borda verde', () => {
    expect(buttonColors('secondary', 'idle').fill).toBeNull()
    expect(buttonColors('secondary', 'hover').stroke).toBe(COLORS.panelStroke)
  })
  it('text variant = sem fill nem borda, cor de link', () => {
    const c = buttonColors('text', 'idle')
    expect(c.fill).toBeNull(); expect(c.stroke).toBeNull()
    expect(c.text).toBe(COLORS.link)
  })
})
describe('buttonScale', () => {
  it('hover cresce, press encolhe, idle/disabled neutro', () => {
    expect(buttonScale('idle')).toBe(1)
    expect(buttonScale('hover')).toBeGreaterThan(1)
    expect(buttonScale('press')).toBeLessThan(1)
    expect(buttonScale('disabled')).toBe(1)
  })
})
```

- [ ] **Step 2: Rodar o teste e ver falhar**

Run: `npm test -- ButtonState` → FAIL.

- [ ] **Step 3: Implementar `src/ui/ButtonState.ts`**

Mapear `(variant, state) → ButtonColors` satisfazendo o teste e a seção 5.4 (primary dourado com texto escuro e variação hover mais clara; secondary transparente/contorno, hover `COLORS.panelStroke` + texto `textHi`; text = `COLORS.link`, hover mais claro; disabled escurecido). `buttonScale`: idle 1, hover 1.04, press 0.97, disabled 1. Sem dependência de Phaser.

- [ ] **Step 4: Rodar o teste e ver passar**

Run: `npm test -- ButtonState` → PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/ButtonState.ts tests/ButtonState.test.ts
git commit -m "feat(ui): lógica pura de estado do Button (ButtonState)"
```

---

## Task 5: `Button.ts` — componente Phaser

**Files:**
- Create: `src/ui/Button.ts`

**Interfaces:**
- Consumes: `buttonColors`/`buttonScale`/`ButtonVariant` (Task 4), `COLORS` (Task 2), `TYPE`/`textStyle` (Task 3).
- Produces:
  ```ts
  interface ButtonOpts { variant?: ButtonVariant; key?: string; onClick: () => void; width?: number }
  export class Button extends Phaser.GameObjects.Container {
    constructor(scene: Phaser.Scene, x: number, y: number, label: string, opts: ButtonOpts)
    setEnabled(enabled: boolean): this
    destroy(fromScene?: boolean): void
  }
  ```

- [ ] **Step 1: Implementar `Button` em `src/ui/Button.ts`**

`Container` com um `Graphics` (painel: fill/stroke de `buttonColors`, cantos arredondados; `variant='text'` sem painel) + `Text` (`textStyle(TYPE.button, { color })`). Estado interno `ButtonVisualState`; em `pointerover/out/down/up` recalcular cores e `buttonScale` e aplicar (tween de scale/alpha). `useHandCursor: true`, hit-area no painel/label; anel de foco opcional. `variant` default `'secondary'`. Se `opts.key`, registrar `scene.input.keyboard.on('keydown-<KEY>', onClick)`. **`reducedMotion`**: quando ativo (mesmo flag de `cameraShake` — consultar como `cameraShake` faz), aplicar o estado final sem tween. `setEnabled(false)` → estado `disabled`, ignora input. `destroy()`: remover listeners de ponteiro, matar tweens do container e **remover o binding de tecla** antes do `super.destroy()`.

- [ ] **Step 2: Typecheck + build**

Run: `npm run typecheck && npm run build` → sem erros (o uso real vem nas Tasks 7–11; aqui garante que compila e exporta a API).

- [ ] **Step 3: Commit**

```bash
git add src/ui/Button.ts
git commit -m "feat(ui): componente Button (variantes, hover/press/foco, tecla, reducedMotion)"
```

> Verificação de comportamento (reducedMotion, limpeza de tecla no `destroy`, hover) acontece via o primeiro consumo real, na Task 7, com checagem no navegador.

---

## Task 6: `SceneTransition.ts` — fade entre cenas

**Files:**
- Create: `src/ui/SceneTransition.ts`

**Interfaces:**
- Produces: `export const SceneTransition = { fadeTo(scene: Phaser.Scene, key: string, data?: object): void }`

- [ ] **Step 1: Implementar `src/ui/SceneTransition.ts`**

`fadeTo`: se `reducedMotion` ativo, `scene.scene.start(key, data)` direto. Senão `scene.cameras.main.fadeOut(180, 0,0,0)` e no evento `CAMERA_FADE_OUT_COMPLETE` chamar `scene.scene.start(key, data)` (a cena destino faz `fadeIn(180)` no seu `create`, ou um helper `fadeInOnStart` reutilizável — escolha do implementer, desde que o destino apareça com fade-in quando `reducedMotion` estiver desligado).

- [ ] **Step 2: Typecheck + build + commit**

Run: `npm run typecheck && npm run build`
```bash
git add src/ui/SceneTransition.ts
git commit -m "feat(ui): SceneTransition.fadeTo (respeita reducedMotion)"
```

---

## Task 7: Migrar `MenuScene` (+ correção D-17)

**Files:**
- Modify: `src/scenes/MenuScene.ts`

**Interfaces:**
- Consumes: `COLORS`, `TYPE`/`textStyle`, `Button`, `SceneTransition` (Tasks 2,3,5,6).

- [ ] **Step 1: Migrar textos e cores**

Trocar todo hex cru por `COLORS.*` e todo estilo de `Text` por `TYPE.*`/`textStyle`. Título com `TYPE.title`.

- [ ] **Step 2: Botões**

"JOGAR" vira o único `Button` `variant:'primary'` (`key:'ENTER'`, `onClick` = `SceneTransition.fadeTo(this, KEYS.INTRO_CRAWL)`). As 7 entradas secundárias viram `Button` `secondary`/`text` em grade/linha compacta, cada uma com sua `key` e `onClick` via `SceneTransition.fadeTo(...)` (mantendo os destinos atuais). Remover os nós de texto `[ X — Y ]` antigos.

- [ ] **Step 3: Corrigir D-17 (bob do título)**

No tween de flutuação do título, trocar o caractere `−` (U+2212) por `-` ASCII no valor (ex.: `y: '-=10'`).

- [ ] **Step 4: Verificação no navegador**

`npm run dev`; no Menu: fonte Pixelify aplicada; "JOGAR" dominante (único primary); hover/cursor em todos os botões; navegação com fade (reduzir `reducedMotion` on/off e confirmar corte direto quando on); título faz o bob; nada de texto transbordando em 800×450; `read_console_messages` sem erros novos. Screenshot.

- [ ] **Step 5: Typecheck + build + commit**

Run: `npm run typecheck && npm test && npm run build`
```bash
git add src/scenes/MenuScene.ts
git commit -m "feat(ui): MenuScene no design system (Button primário, fade, fix bob D-17)"
```

---

## Task 8: Migrar `ProfileSelectScene`

**Files:**
- Modify: `src/scenes/ProfileSelectScene.ts`

**Interfaces:**
- Consumes: `COLORS`, `TYPE`/`textStyle`, `Button`, `SceneTransition`.

- [ ] **Step 1: Migrar cores/tipografia e slots**

Hex→`COLORS.*`, estilos→`TYPE.*`. Estilizar os slots de perfil com `COLORS.slot/slotActive/slotEmpty` (não mais 3 caixas vazias idênticas e sem graça). **Não** adicionar sprite de personagem novo (depende da sessão de sprites).

- [ ] **Step 2: Botões e navegação**

Ações (criar/selecionar/cancelar/excluir) viram `Button` com variante adequada; navegação de saída via `SceneTransition.fadeTo`. Preservar o fluxo atual de criação/seleção/exclusão de perfil e a entrada de nome.

- [ ] **Step 3: Verificação no navegador**

Criar um perfil, selecionar, excluir (confirm) — fluxo intacto; fonte/paleta aplicadas; sem overflow; sem erro no console. Screenshot.

- [ ] **Step 4: Typecheck + build + commit**

Run: `npm run typecheck && npm test && npm run build`
```bash
git add src/scenes/ProfileSelectScene.ts
git commit -m "feat(ui): ProfileSelectScene no design system"
```

---

## Task 9: Migrar `GameOverScene`

**Files:**
- Modify: `src/scenes/GameOverScene.ts`

**Interfaces:**
- Consumes: `COLORS`, `TYPE`/`textStyle`, `Button`, `SceneTransition`.

- [ ] **Step 1: Migrar e trocar botões**

Hex→`COLORS.*` (fundo de perigo `COLORS.bgDanger`), estilos→`TYPE.*`; ações (tentar de novo / menu) viram `Button`; saídas via `SceneTransition.fadeTo`. Preservar os efeitos existentes (embers/vignette).

- [ ] **Step 2: Verificação no navegador**

Forçar game over (ou disparar a cena) e conferir fonte/cores/botões/fade e efeitos preservados; sem overflow nem erro. Screenshot.

- [ ] **Step 3: Typecheck + build + commit**

Run: `npm run typecheck && npm test && npm run build`
```bash
git add src/scenes/GameOverScene.ts
git commit -m "feat(ui): GameOverScene no design system"
```

---

## Task 10: Migrar `LevelCompleteScene`

**Files:**
- Modify: `src/scenes/LevelCompleteScene.ts`

**Interfaces:**
- Consumes: `COLORS`, `TYPE`/`textStyle`, `Button`, `SceneTransition`.

- [ ] **Step 1: Migrar e unificar dourados**

Hex→`COLORS.*`; unificar os ~4 "dourados" distintos em `COLORS.gold` (e medalhas em `gold/silver/bronze`); estilos→`TYPE.*`; ações viram `Button`; saídas via `SceneTransition.fadeTo`. Preservar confete/contagem de score/pop de medalha.

- [ ] **Step 2: Verificação no navegador**

Disparar a cena de conclusão e conferir dourado único, fonte/botões/fade e as animações preservadas; sem overflow nem erro. Screenshot.

- [ ] **Step 3: Typecheck + build + commit**

Run: `npm run typecheck && npm test && npm run build`
```bash
git add src/scenes/LevelCompleteScene.ts
git commit -m "feat(ui): LevelCompleteScene no design system (dourado unificado)"
```

---

## Task 11: Migrar `PauseScene`

**Files:**
- Modify: `src/scenes/PauseScene.ts`

**Interfaces:**
- Consumes: `COLORS`, `TYPE`/`textStyle`, `Button`.

- [ ] **Step 1: Reconstruir com o sistema**

Trocar o box cru `0x000000,0.8` e os números mágicos (`400,225`) por layout derivado de `GAME_WIDTH/HEIGHT`, painel com `COLORS.panel/panelStroke`, títulos/labels em `TYPE.*`, ações (continuar / menu / configurações) como `Button`. (SceneTransition não se aplica a overlay de pausa — a pausa usa `scene.resume`/`launch` como hoje; manter esse mecanismo.)

- [ ] **Step 2: Verificação no navegador**

Em jogo, pausar (ESC): overlay estilizado, botões funcionam (continuar/menu), fonte/paleta aplicadas, sem overflow nem erro. Screenshot.

- [ ] **Step 3: Typecheck + build + commit**

Run: `npm run typecheck && npm test && npm run build`
```bash
git add src/scenes/PauseScene.ts
git commit -m "feat(ui): PauseScene no design system"
```

---

## Encerramento

Ao final das 11 tasks: abrir PR contra `main`. Listar no corpo os follow-ups (12 cenas restantes; ícones sprite; hit-stop; acessibilidade; responsividade de HUD) como próximos passos do Nível 1/2.
