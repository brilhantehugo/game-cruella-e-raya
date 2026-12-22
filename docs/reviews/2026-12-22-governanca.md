# Revisão de Governança & Arquitetura — Cruella & Raya

**Data:** 2026-12-22
**Revisor:** Governança / Arquitetura / Qualidade de código / Tooling
**Escopo:** arquitetura & fronteiras de módulos, estado & persistência, type-safety, estratégia de testes, build/tooling/CI, tratamento de erros, documentação/governança.
**Fora de escopo:** arte, áudio, level design, game feel (cobertos por outros revisores).

---

## 1. Sumário executivo

O projeto está em estado **estruturalmente melhor do que a reputação sugere**: o build passa limpo, há 461 testes unitários verdes, a lógica de domínio (estado, scoring, migração de saves, conquistas) está razoavelmente isolada em módulos testáveis, e a decomposição da `GameScene` em colaboradores (`BossSetup`, `CollisionSetup`, `ItemCollectHandler`, `LevelBuilder`, `BossIntro`) já começou e está documentada em `docs/superpowers/`.

Os problemas que o impedem de atingir padrão de mercado são de **confiabilidade de processo e de disciplina de tipos**, não de lógica quebrada:

1. **Nenhum portão de qualidade no CI.** O workflow de deploy (`.github/workflows/deploy.yml`) só roda `npm run build` e publica. Testes unitários e E2E **nunca** rodam em CI — um commit que quebre 461 testes vai para produção na mesma.
2. **A maior parte do código não é coberta por testes de integração.** Os testes unitários rodam contra um mock manual mínimo de Phaser (`tests/__mocks__/phaser.ts`, ~10 métodos stubados). Os dois maiores arquivos — `BootScene.ts` (1452 LOC) e `GameScene.ts` (716 LOC), ~2168 LOC somadas — têm **zero** cobertura unitária; só o único smoke E2E os exercita.
3. **`BootScene` é um god-object de fato:** ~1380 das 1452 linhas são geração procedural de texturas inline dentro de `create()`, com centenas de números mágicos de desenho.
4. **Type-safety furada em fronteiras entre cenas:** 19 usos de `as any`, a maioria para acessar métodos de outras cenas (`this.scene.get(KEYS.UI) as any`) e para duck-typing de inimigos (`(e as any).setPlayerPos`).
5. **Configuração global mutável:** `_applyUpgrades()` **sobrescreve** o objeto `PHYSICS` compartilhado em tempo de execução — um acoplamento global frágil.

Nenhum desses é um defeito de lógica; são dívidas de arquitetura e tooling que aumentam o risco de regressão silenciosa à medida que o jogo cresce. A remediação é de esforço médio e quase toda incremental.

---

## 2. Baseline atual (medido nesta revisão)

| Métrica | Valor |
|---|---|
| `npm run build` (tsc + vite) | ✅ **passa**, exit 0, ~3.7 s |
| `npm test` (vitest) | ✅ **461 testes / 32 arquivos, todos passam**, ~1.5 s |
| `npm run test:e2e` (playwright) | 1 spec de smoke (`gameplay.spec.ts`) + `boot.spec.ts` — não executado em CI |
| Bundle de produção | **1 chunk único de 1.74 MB** (408 KB gzip); aviso do Vite de chunk > 500 KB |
| LOC TypeScript | 13.584 em `src/` |
| Dependência de runtime | só `phaser ^3.87` |
| `strict` em tsconfig | `true` (mas sem flags adicionais) |
| Ocorrências de `any` / `as any` | 19 |
| `console.*` em `src/` | 2 (ambos `console.warn` legítimos) |
| `TODO`/`FIXME`/`HACK` | 0 |
| CLAUDE.md versionado | ❌ nenhum (`.claude/` está no `.gitignore`) |

**Conclusão do baseline:** verde em build e testes. A fraqueza não é "o que está quebrado hoje", é "o que vai quebrar sem ninguém perceber".

---

## 3. Benchmark vs. padrão de mercado (indie pequeno Phaser/TS)

| Área | Esperado num indie TS saudável | Estado atual | Veredito |
|---|---|---|---|
| CI roda testes antes de deploy | sim (unit + lint + typecheck obrigatórios) | só build | ❌ |
| Typecheck separado do bundle | `tsc --noEmit` como passo próprio | acoplado a `build` | ⚠️ |
| Code splitting / vendor chunk | Phaser em chunk separado, cacheável | chunk único 1.74 MB | ⚠️ |
| `strict` + flags extras | `noUnusedLocals`, `noUncheckedIndexedAccess`, `forceConsistentCasing` | só `strict` | ⚠️ |
| Lint/format | ESLint + Prettier | **ausentes** | ❌ |
| Cobertura das rotas críticas | lógica de jogo coberta | lógica ✅, cenas ❌ | ⚠️ |
| E2E determinístico | espera por estado, não por tempo | 7× `waitForTimeout` fixos | ⚠️ |
| Convenções versionadas | `CLAUDE.md`/`CONTRIBUTING` no repo | só em `docs/superpowers/` (gitignore em `.claude/`) | ⚠️ |
| Números mágicos centralizados | constantes nomeadas | `SCORING` existe mas é contornado | ⚠️ |
| Config imutável | constantes `readonly`/congeladas | `PHYSICS` mutado em runtime | ❌ |

---

## 4. Tabela de achados

Severidade: **Alta** = risco de regressão silenciosa / produção · **Média** = dívida que compõe com o tempo · **Baixa** = higiene.
Escores 1–5 (Impacto = benefício de corrigir; Risco = risco de introduzir regressão ao corrigir; Esforço = custo).

| # | Achado | Sev. | Evidência (arquivo:linha) | Impacto / I·R·E |
|---|---|---|---|---|
| G1 | CI não roda testes — deploy publica mesmo com testes quebrados | **Alta** | `.github/workflows/deploy.yml:30-32` (só `npm run build`) | Qualquer regressão lógica vai a produção. **I5 · R1 · E1** |
| G2 | Cenas maiores sem cobertura; testes rodam contra mock Phaser mínimo | **Alta** | `tests/__mocks__/phaser.ts:1-47`; `BootScene.ts` (1452) e `GameScene.ts` (716) não testados | Mudanças nas cenas não têm rede de segurança. **I4 · R2 · E4** |
| G3 | `BootScene` é god-object: ~1380/1452 linhas de geração de textura inline em `create()` | **Alta** | `src/scenes/BootScene.ts:40-1429` | Ilegível, intestável, números mágicos em massa. **I4 · R3 · E4** |
| G4 | `PHYSICS` global é **mutado** em runtime por upgrades | **Alta** | `src/scenes/GameScene.ts:660-673` (`PHYSICS.BARK_RADIUS = …`) | Estado global compartilhado mutável; ordem de init vira bug latente; impossível paralelizar testes. **I4 · R3 · E3** |
| G5 | Type-safety furada entre cenas: 19× `as any` | **Média** | `GameScene.ts:89,236,448,574-592`; `EndingScene.ts:27`; `AchievementsScene.ts:27,108-113`; `Player.ts:47` | Acoplamento não verificado; refactors silenciosamente quebram. **I3 · R2 · E3** |
| G6 | `SCORING` existe mas é contornado por literais mágicos | **Média** | `GameScene.ts:359,432`; `CollisionSetup.ts:180,221`; `ItemCollectHandler.ts:26,35` vs. `constants.ts:171-176` | Pontuação inconsistente/duplicada; comentário "net = +100" denuncia fragilidade. **I3 · R2 · E2** |
| G7 | E2E não-determinístico — 7× `waitForTimeout` fixos, teclas possivelmente desalinhadas | **Média** | `tests/e2e/gameplay.spec.ts:31-59` (`KeyS`/`Space` vs. README `TAB`/`X`) | Flaky; pode passar/falhar por timing, não por correção. **I3 · R2 · E2** |
| G8 | Sem code splitting — bundle único 1.74 MB | **Média** | log do build; `vite.config.ts:5-9` (sem `manualChunks`) | Carregamento inicial lento; Phaser não cacheável entre deploys. **I3 · R1 · E2** |
| G9 | `tsconfig` só com `strict`; faltam flags de higiene; sem ESLint/Prettier | **Média** | `tsconfig.json:1-14`; `package.json` sem lint | Código morto e index-access inseguro passam despercebidos. **I3 · R2 · E2** |
| G10 | Erros engolidos em silêncio; sem error boundary global | **Média** | `ProfileManager.ts:64,110,130,299-301` (catch vazio); `BootScene.ts:11` (loaderror silenciado); `main.ts` sem `window.onerror` | Falhas de save/asset invisíveis; sem sinal em produção. **I3 · R1 · E2** |
| G11 | Convenções de projeto não versionadas (`.claude/` em `.gitignore`); sem `CONTRIBUTING`/`CLAUDE.md` no repo | **Baixa** | `.gitignore:7`; ausência de `CLAUDE.md` versionado | Governança depende de estado local não compartilhado. **I2 · R1 · E1** |
| G12 | `typecheck` acoplado ao `build`; sem script `typecheck`/`lint` isolado | **Baixa** | `package.json:8` (`"build": "tsc && vite build"`) | Feedback de tipos só via build completo. **I2 · R1 · E1** |
| G13 | Singletons globais (`gameState`, `profileManager`) sem reset explícito dificultam isolamento de testes | **Baixa** | `GameState.ts:193`; `ProfileManager.ts:306` | Testes dependem de ordem/estado de módulo. **I2 · R2 · E3** |
| G14 | `_makePixelSprite` morto/legado em `BootScene` | **Baixa** | `src/scenes/BootScene.ts:1431-1451` (privado, sem chamador — sprites agora vêm de PNG) | Código morto confunde manutenção. **I1 · R1 · E1** |

---

## 5. Plano de remediação faseado

### Fase 0 — Quick wins (1 dia, risco quase nulo)

Portão de qualidade e higiene barata. Faz o maior corte de risco pelo menor esforço.

- **G1 — Adicionar portão de CI.** Novo workflow `.github/workflows/ci.yml` em `pull_request` + `push`: `npm ci` → `npm run typecheck` → `npm test` → (opcional) `npm run test:e2e`. Tornar o `deploy.yml` dependente desse job ou duplicar os passos antes do `build`. *(I5·R1·E1)*
- **G12 — Script isolado.** Adicionar `"typecheck": "tsc --noEmit"` ao `package.json`. *(I2·R1·E1)*
- **G11 — Versionar governança.** Criar `CLAUDE.md` e/ou `CONTRIBUTING.md` na raiz com as convenções que hoje só vivem em `docs/superpowers/`; remover `.claude/` do gitignore apenas para a parte de convenções compartilháveis (mantendo segredos fora). *(I2·R1·E1)*
- **G14 — Remover `_makePixelSprite`** (`BootScene.ts:1431-1451`) — código morto confirmado. *(I1·R1·E1)*
- **G8 — Code splitting mínimo.** `build.rollupOptions.output.manualChunks` em `vite.config.ts` isolando `phaser` num vendor chunk cacheável. *(I3·R1·E2)*

### Fase 1 — Higiene de tipos e constantes (2–3 dias)

- **G6 — Centralizar scoring.** Substituir literais `50/500/10` por `SCORING.ENEMY_KILL/GOLDEN_BONE/BONE` em `GameScene.ts:359,432`, `CollisionSetup.ts:180,221`, `ItemCollectHandler.ts:26,35`. Encapsular a lógica "+50 do evento `died` + 50 extra = +100" numa função nomeada em vez de comentário. *(I3·R2·E2)*
- **G9 — Endurecer tsconfig + lint.** Adicionar `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`, `forceConsistentCasingInFileNames`; introduzir ESLint (`@typescript-eslint`) + Prettier com script `lint`, plugado no CI da Fase 0. Esperar alguns ajustes por `noUncheckedIndexedAccess` (acessos a `tiles[row][col]` em `GameScene.ts:279`). *(I3·R2·E2)*
- **G5 — Tipar fronteiras entre cenas.** Trocar `this.scene.get(KEYS.UI) as any` por interfaces explícitas (ex.: `interface AchievementToaster { showAchievementToast(...) }`) e um helper tipado `getScene<T>()`. Substituir o duck-typing `(e as any).setPlayerPos` por uma interface `PlayerTracker { setPlayerPos(x,y): void }` com `type guard`. *(I3·R2·E3)*

### Fase 2 — Desacoplar estado global (2–3 dias)

- **G4 — Tornar `PHYSICS` imutável e derivar upgrades.** Parar de mutar `PHYSICS.*` em `_applyUpgrades()` (`GameScene.ts:660-673`). `PHYSICS` vira `as const`/congelado; os valores efetivos de bark/dash/swap passam a ser calculados num objeto por-partida (ex.: `RunTuning` derivado de upgrades) consumido por `Player`/entidades. Remove a fonte de bug de ordem-de-init. *(I4·R3·E3)*
- **G13 — Reset explícito de singletons.** Expor `profileManager.reset()`/injeção de storage para que testes não dependam de estado de módulo; já existe `gameState.reset()`. *(I2·R2·E3)*
- **G10 — Observabilidade de erros.** Substituir `catch {}` silenciosos em `ProfileManager` por um logger central (dev: `console.warn`; prod: no-op ou hook). Adicionar `window.onerror`/`unhandledrejection` em `main.ts` e logar `loaderror` de assets em vez de engolir. *(I3·R1·E2)*

### Fase 3 — Estrutural: cobertura de cenas e decomposição do Boot (1–2 semanas)

- **G3 — Extrair geração de texturas do `BootScene`.** Mover o corpo procedural (`BootScene.ts:52-1419`) para módulos data-driven (ex.: `src/sprites/textures/*.ts` com descritores + um `TextureFactory`). Objetivo: `BootScene.create()` vira orquestração (<150 LOC). Permite testar os descritores como dados puros e elimina centenas de números mágicos. *(I4·R3·E4)*
- **G2 — Elevar o mock de Phaser e cobrir cenas críticas.** Expandir `tests/__mocks__/phaser.ts` o suficiente para testar os colaboradores de `GameScene` (`CollisionSetup`, `ItemCollectHandler`, `_applyUpgrades`, fall-zone) de forma unitária, OU introduzir testes de componente headless. Mirar a lógica, não o rendering. *(I4·R2·E4)*
- **G7 — Tornar o E2E determinístico.** Substituir `waitForTimeout` (`gameplay.spec.ts:31-59`) por `waitForFunction`/`expect.poll` sobre estado observável (ex.: expor `window.__gameState` em dev). Reconciliar as teclas do teste (`KeyS`/`Space`) com os bindings reais documentados (README cita `TAB`/`X`). Rodar no CI (Fase 0). *(I3·R2·E2)*

---

## 6. Sequência recomendada

```
Fase 0 (CI + quick wins) ─► trava regressões ANTES de mexer no resto
      │
      ▼
Fase 1 (tipos/constantes) ─► rede de lint+scoring reduz risco das próximas fases
      │
      ▼
Fase 2 (estado global)    ─► remove acoplamento frágil (G4 é o de maior valor estrutural)
      │
      ▼
Fase 3 (cenas/Boot/E2E)   ─► investimento maior, feito por último com a rede já montada
```

Prioridade absoluta: **G1 (CI)** primeiro — é o único achado onde o custo é ~1 hora e o benefício protege todo o resto do trabalho. Depois **G4** (config global mutável) e **G3/G2** (god-object + cobertura) como os investimentos estruturais de maior retorno.
