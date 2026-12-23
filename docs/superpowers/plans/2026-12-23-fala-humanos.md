# Balões de Fala dos Humanos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quando um humano avista a cachorra (transição para `DETECT`), ele exibe um balão de fala curto (~2s) com uma frase sorteada do pool do seu tipo, substituindo o ícone `"!"`.

**Architecture:** Três peças. (1) `humanLines.ts` — dados + seletor puro e testável (sem Phaser). (2) `SpeechBubble.ts` — componente visual Phaser (Container) que segue o humano, respeita `reducedMotion`, e se autodestrói. (3) Hook em `HumanEnemy`: um identificador de tipo por subclasse e, no ponto de `_showDetectIcon()`, instanciar o balão com cooldown por instância.

**Tech Stack:** TypeScript, Phaser 3 (Arcade), vitest. Design system: `src/ui/theme.ts` (`COLORS`), `src/ui/typography.ts` (`TYPE`, `textStyle`).

**Spec:** `docs/superpowers/specs/2026-12-22-fala-humanos-design.md`

## Global Constraints

- Nenhuma frase é falada por inimigos animais (`gato`, `pombo`, `rato`), `aspirador`, ou chefes — garantido por construção: só subclasses de `HumanEnemy` instanciam o balão, e só tipos com pool definido falam.
- Só PT-BR; sem áudio; não altera a lógica de perseguição/ataque.
- Canvas 800×450; o balão deve caber e seguir o X do humano enquanto visível, como o ícone atual.
- Fonte via `textStyle(TYPE.small, …)`; cores via `COLORS` (nunca hex cru).
- Respeitar `gameState.reducedMotion` (singleton em [GameState.ts:197](src/GameState.ts:197)): sem tween de pop/fade — aparece e some direto.
- Cooldown por humano ~6000ms; balão vive ~2000ms.
- Reconciliação design↔código (decisão do autor do plano): os tipos reais que usam `HumanEnemy` são as 6 subclasses — `Hugo`, `Hannah` (de casa, usam o nome), `Zelador`, `Morador`, `Porteiro`, `Seguranca` (estranhos, genéricos). Não existe classe `Dono`; como o Hugo é "o dono do apartamento", as frases do pool `dono` do design são **mescladas ao pool de `hugo`**. Chaves de pool: `hugo | hannah | zelador | morador | porteiro | seguranca`.

## Review Focus

- **Texto longo não cabe / estoura o canvas:** o balão auto-dimensiona ao texto; a frase mais longa ("Minha cachorra! Cruella, para!") renderizada em `TYPE.small` deve caber dentro de 800px com padding. Verificação: code-review de Task 2 (largura do fundo = largura do texto + 2·padding, sem largura fixa) + navegador em Task 4 com a frase longa.
- **Vazamento de timer/objeto ao destruir o humano no meio da fala:** se o humano é destruído (capturado, fase trocada) enquanto o balão está visível, o timer de autodestruição e o Container não podem vazar. Verificação: code-review de Task 2 (`SpeechBubble.destroy()` remove seu próprio `TimerEvent` antes do `super.destroy()`) + Task 4 (`HumanEnemy` destrói o balão ativo no seu cleanup).
- **Tipo desconhecido / sem pool:** `pickHumanLine` com tipo sem pool retorna `null` → nenhum balão. Teste pinado: Task 1.
- **`{nome}` só para "de casa":** estranhos nunca recebem o nome da cachorra, mesmo que a frase contenha `{nome}` por engano. Teste pinado: Task 1 (estranho com `{nome}` no template → placeholder não é substituído OU pool de estranho nunca contém `{nome}`; o seletor só aplica substituição para tipos "de casa").
- **Re-detecção dentro do cooldown:** entrar em `DETECT`, sair, e re-entrar antes de 6000ms não reexibe. Teste pinado: Task 3 (cooldown como função pura `canSpeak(lastSpokenAt, now, cooldown)`).

---

### Task 1: Dados e seletor de frases (`humanLines.ts`)

**Files:**
- Create: `src/entities/enemies/humanLines.ts`
- Test: `tests/humanLines.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `type HumanLineType = 'hugo' | 'hannah' | 'zelador' | 'morador' | 'porteiro' | 'seguranca'`
  - `type DogName = 'Raya' | 'Cruella'`
  - `pickHumanLine(type: string, dogName: DogName, rng?: () => number): string | null` — retorna uma frase pronta (com `{nome}` já substituído quando "de casa"), ou `null` se o tipo não tem pool. `rng` default `Math.random` (injetável para teste determinístico).
  - `HOME_TYPES: ReadonlySet<string>` — `{'hugo','hannah'}` (tipos que usam o nome).

- [ ] **Step 1: Write the failing test** em `tests/humanLines.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { pickHumanLine } from '../src/entities/enemies/humanLines'

describe('pickHumanLine', () => {
  const first = () => 0 // rng que sempre escolhe o índice 0 do pool

  it('tipo de casa substitui {nome} pela cachorra ativa', () => {
    const line = pickHumanLine('hugo', 'Cruella', first)
    expect(line).not.toBeNull()
    expect(line).not.toContain('{nome}')
    expect(line).toContain('Cruella')
  })

  it('tipo estranho nunca contém o nome da cachorra', () => {
    const line = pickHumanLine('zelador', 'Raya', first)
    expect(line).not.toBeNull()
    expect(line).not.toContain('Raya')
    expect(line).not.toContain('{nome}')
  })

  it('tipo sem pool retorna null', () => {
    expect(pickHumanLine('gato', 'Raya', first)).toBeNull()
    expect(pickHumanLine('aspirador', 'Raya', first)).toBeNull()
  })

  it('sorteia dentro do pool do tipo (rng determinístico)', () => {
    const a = pickHumanLine('seguranca', 'Raya', () => 0)
    const b = pickHumanLine('seguranca', 'Raya', () => 0.99)
    expect(a).not.toBeNull()
    expect(b).not.toBeNull()
    expect(a).not.toEqual(b) // índices diferentes do pool
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/humanLines.test.ts`
Expected: FAIL (módulo/função não existe).

- [ ] **Step 3: Implement `humanLines.ts`**

Defina os pools (templates PT-BR da spec §"Conteúdo"; mescle o pool `dono` em `hugo`):
- `hugo`: `['{nome}, quieta aí!', 'Cadê você indo, {nome}?', '{nome}, não é hora de brincar!', '{nome}, volta pra casa!', 'Minha cachorra! {nome}, para!', 'Não corre, {nome}!']`
- `hannah`: `['{nome}! Volta já aqui!', 'Ai, {nome}, de novo não!', 'Fica no corredor, {nome}!']`
- `zelador`: `['Fora daqui, vira-lata!', 'Cachorro no prédio?! Xô!', 'Sai da minha área!']`
- `morador`: `['Ei! Um cachorro solto!', 'De onde saiu esse bicho?', 'Um cão aqui?!']`
- `porteiro`: `['Cachorro não entra aqui!', 'Ô, animal, volta!', 'Área restrita!']`
- `seguranca`: `['Parado aí, cachorro!', 'Peguei você!', 'Segura esse cão!']`

`pickHumanLine`: se `type` não é chave do mapa de pools → `null`. Senão, índice = `Math.floor(rng() * pool.length)`; pega o template; se `HOME_TYPES.has(type)` substitui todas as ocorrências de `{nome}` por `dogName`, senão retorna o template como está.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/humanLines.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/entities/enemies/humanLines.ts tests/humanLines.test.ts
git commit -m "feat(enemies): pool de frases dos humanos + seletor puro"
```

---

### Task 2: Componente visual `SpeechBubble`

**Files:**
- Create: `src/ui/SpeechBubble.ts`

**Nota de teste (decisão do autor do plano, durante a execução):** o repositório **não unit-testa componentes que estendem `Phaser.GameObjects.Container`** — o irmão `Button` tem apenas `ButtonState.test.ts` (lógica pura) e é verificado no navegador. Forçar um mock Phaser para o `SpeechBubble` não tem precedente e seria frágil. Portanto o `SpeechBubble` **estende `Container` como o `Button` e é verificado no navegador** (Task 4), sem vitest próprio. A corretude de layout e de cleanup é garantida por code-review do diff + navegador (ver Review Focus).

**Interfaces:**
- Consumes: `COLORS` (theme), `TYPE`/`textStyle` (typography), `gameState.reducedMotion`.
- Produces: `class SpeechBubble extends Phaser.GameObjects.Container`
  - `new SpeechBubble(scene, x, y, text: string, opts?: { lifespanMs?: number })` — lifespan default 2000.
  - `follow(x: number): void` — reposiciona o Container no X dado (chamado pelo humano a cada update enquanto visível).
  - `destroy()` — override que remove o `TimerEvent` interno antes do super.
  - Layout: texto em `textStyle(TYPE.small, { color: COLORS.bg })` (texto escuro); fundo arredondado (`scene.add.graphics` ou `rexRoundRectangle`/`fillRoundedRect`) em `COLORS.textHi` (branco) com contorno fino (`COLORS.panelStroke` ou `COLORS.textLo`); **largura do fundo = largura do texto + 2·padding** (padding ~6px); rabicho (triângulo) apontando para baixo, centralizado. Posição vertical ~y-44 (acima da cabeça). `setDepth(10)`.
  - Animação: se `!gameState.reducedMotion`, "pop" via tween de escala (0.7→1, ~120ms) na entrada e fade-out (~150ms) no fim; se `reducedMotion`, aparece direto e some direto. Ao fim de `lifespanMs`, autodestrói (`scene.time.delayedCall`, guardado para cleanup).

- [ ] **Step 1: Implement `SpeechBubble.ts`** conforme a interface acima (seguindo o estilo de `src/ui/Button.ts`: estende `Container`, usa `scene.add.graphics()`/`scene.add.text()`, `textStyle`, lê `gameState.reducedMotion`, `scene.add.existing(this)`). Mede o texto, desenha fundo+rabicho, aplica (ou não) os tweens conforme `reducedMotion`, agenda a autodestruição com `scene.time.delayedCall` e **guarda o handle do timer**. O `destroy()` override remove esse `TimerEvent` (`.remove()`/`.destroy()`) antes do `super.destroy()`, com guarda contra chamada dupla.

- [ ] **Step 2: Gate — typecheck**

Run: `npm run typecheck`
Expected: sem erros.

- [ ] **Step 3: Gate — suíte existente não quebra**

Run: `npm test`
Expected: toda a suíte passa (nenhum teste novo nesta task; só confirmar que nada regrediu com o import/compilação).

- [ ] **Step 4: Commit**

```bash
git add src/ui/SpeechBubble.ts
git commit -m "feat(ui): SpeechBubble — balão auto-dimensionado com reducedMotion"
```

(Verificação visual/render e cleanup acontecem no navegador em Task 4, consistente com como `Button` foi verificado.)

---

### Task 3: Cooldown puro no ciclo de detecção

**Files:**
- Modify: `src/entities/enemies/humanLines.ts`
- Test: `tests/humanLines.test.ts` (adiciona describe)

**Interfaces:**
- Produces: `canSpeak(lastSpokenAt: number | null, now: number, cooldownMs?: number): boolean` — `cooldownMs` default 6000. `true` se `lastSpokenAt === null` ou `now - lastSpokenAt >= cooldownMs`.

- [ ] **Step 1: Write the failing test** (adicionar a `tests/humanLines.test.ts`):

```typescript
import { canSpeak } from '../src/entities/enemies/humanLines'

describe('canSpeak', () => {
  it('fala quando nunca falou', () => {
    expect(canSpeak(null, 1000)).toBe(true)
  })
  it('bloqueia dentro do cooldown', () => {
    expect(canSpeak(1000, 1000 + 5999)).toBe(false)
  })
  it('libera ao fim do cooldown', () => {
    expect(canSpeak(1000, 1000 + 6000)).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/humanLines.test.ts`
Expected: FAIL (`canSpeak` não exportado).

- [ ] **Step 3: Implement `canSpeak`** em `humanLines.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/humanLines.test.ts`
Expected: PASS (todos).

- [ ] **Step 5: Commit**

```bash
git add src/entities/enemies/humanLines.ts tests/humanLines.test.ts
git commit -m "feat(enemies): canSpeak — cooldown puro de fala"
```

---

### Task 4: Hook no `HumanEnemy` + identificador de tipo nas subclasses

**Files:**
- Modify: `src/entities/enemies/HumanEnemy.ts`
- Modify: `src/entities/npc/Hugo.ts`, `src/entities/npc/Hannah.ts`, `src/entities/enemies/Zelador.ts`, `src/entities/enemies/Morador.ts`, `src/entities/enemies/Porteiro.ts`, `src/entities/enemies/Seguranca.ts`
- Test: verificação no navegador (abaixo) — sem novo vitest (integração Phaser/estado). A lógica pura já está coberta por Tasks 1 e 3.

**Interfaces:**
- Consumes: `pickHumanLine`, `canSpeak`, `HumanLineType` (Task 1/3); `SpeechBubble` (Task 2); `gameState.activeDog` + `reducedMotion`.
- Produces: comportamento novo; nenhuma API para tasks posteriores.

- [ ] **Step 1: Adicionar identificador de tipo ao `HumanEnemy`**

Adicionar um parâmetro ao construtor de `HumanEnemy`: `lineType: HumanLineType` (guardado em `protected readonly _lineType`). Atualizar as 6 subclasses para passá-lo: Hugo→`'hugo'`, Hannah→`'hannah'`, Zelador→`'zelador'`, Morador→`'morador'`, Porteiro→`'porteiro'`, Seguranca→`'seguranca'`. (Escolha de assinatura do implementador: parâmetro posicional novo ou campo via config; preferir o que menos mexe nas chamadas `super(...)` existentes.)

- [ ] **Step 2: Substituir `_showDetectIcon()` pelo balão**

Em `_showDetectIcon()` ([HumanEnemy.ts:231](src/entities/enemies/HumanEnemy.ts:231)): no lugar de criar o Text `"!"`, chamar um novo método `_speak()`:
- Se `!canSpeak(this._lastSpokenAt, this.scene.time.now)` → return.
- `const name = gameState.activeDog === 'cruella' ? 'Cruella' : 'Raya'`
- `const line = pickHumanLine(this._lineType, name)`; se `null` → return (sem balão).
- Destruir balão anterior se existir; criar `this._bubble = new SpeechBubble(this.scene, this.x, this.y - 44, line)`; `this._lastSpokenAt = this.scene.time.now`.
- Adicionar campos `private _bubble: SpeechBubble | null = null` e `private _lastSpokenAt: number | null = null`. (Remover `_detectIcon`/`_hideDetectIcon` OU mantê-los sem uso — preferir remover para não deixar código morto; `_hideDetectIcon` era chamado em 100 e 115: substituir essas chamadas por `this._bubble?.follow` não se aplica, então apenas remover as chamadas de hide, já que o balão se autodestrói por tempo. Confirmar que remover as chamadas em 100/115 não deixa o `!` órfão.)

- [ ] **Step 3: Seguir o humano e limpar no destroy**

- No `update()`/`preUpdate` do `HumanEnemy` (onde a posição é atualizada a cada frame), se `this._bubble?.active` → `this._bubble.follow(this.x)`.
- Garantir cleanup: no caminho de destruição do humano (override de `destroy()` em `HumanEnemy`, chamando `super.destroy()`; ver base `Enemy` em [Enemy.ts](src/entities/Enemy.ts) que chama `this.destroy()` ao acordar/capturar), destruir `this._bubble` se ativo. Isso evita o vazamento descrito em Review Focus.

- [ ] **Step 4: Gates**

Run: `npm run typecheck`
Expected: sem erros.

Run: `npm test`
Expected: toda a suíte passa (inclui Tasks 1/3).

Run: `npm run build`
Expected: build ok.

- [ ] **Step 5: Verificação no navegador**

Iniciar o dev server (preview `Vite Dev Server`), abrir uma fase com um humano (ex. Zelador no World 2, ou Hugo/Hannah no World 1), atrair a cachorra ao cone de visão:
- Confirmar que o balão aparece no avistamento (no lugar do `!`), com a frase do tipo certo.
- Para Hugo/Hannah: a frase contém o nome da cachorra ativa (Raya/Cruella). Para Zelador/Morador/etc.: genérica.
- O balão segue o humano, some após ~2s, e não reexibe imediatamente (cooldown).
- Ativar `reducedMotion` (Configurações) e confirmar que o balão aparece/some sem pop/fade.
- Capturar screenshot do balão visível como prova.

- [ ] **Step 6: Commit**

```bash
git add src/entities/enemies/HumanEnemy.ts src/entities/npc/Hugo.ts src/entities/npc/Hannah.ts src/entities/enemies/Zelador.ts src/entities/enemies/Morador.ts src/entities/enemies/Porteiro.ts src/entities/enemies/Seguranca.ts
git commit -m "feat(enemies): humanos falam ao avistar a cachorra (substitui o ! por balão)"
```
