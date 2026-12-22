# Relatório Consolidado de Revisão — Cruella & Raya

**Data:** 2026-12-22
**Método:** 6 agentes dedicados, um por área, cada um com plano próprio em `docs/reviews/`.
**Pergunta do dono:** "os elementos estão muito fora dos aspectos aceitáveis de jogos no mercado."

Planos por área:
- [Governança & Arquitetura](2026-12-22-governanca.md)
- [Design & UX](2026-12-22-design-ux.md)
- [Gameplay & Mecânica](2026-12-22-gameplay.md)
- [Fases / Level design](2026-12-22-fases.md)
- [Imagens / Arte](2026-12-22-imagens.md)
- [Sons / Áudio](2026-12-22-sons.md)

---

## 1. Veredito cruzado (a mesma conclusão em 6 áreas independentes)

As seis revisões, feitas **sem combinar entre si**, chegaram ao mesmo diagnóstico:

> **O jogo NÃO está "sem fundamentos". O esqueleto é, na maioria das áreas, acima da média de um indie pequeno. O que o derruba abaixo do padrão de mercado são (A) alguns bugs de correção concretos, (B) a ausência de padrões/sistemas compartilhados, e (C) a ausência de portões de qualidade que impeçam regressão.**

Evidência de que a base é sólida:
- **Gameplay:** já existem coyote time, jump buffer, variable jump, hitstop no stomp, counter-windows e scaling por mundo.
- **Design:** já existe muito "juice" (10+ bursts de partículas, confete, shake com respeito a reduced-motion).
- **Governança:** build limpo, **461 testes verdes**, lógica de domínio isolada e testável.
- **Áudio:** 9 BGMs + 15 SFX procedurais (base técnica real, só com timbre datado).
- **Arte:** os 6 animais são spritesheets animados de acabamento ok.

O problema real, repetido em todas as áreas, é **fragmentação e falta de acabamento**, não ausência de trabalho.

---

## 2. Os 3 bugs que o dono relatou — status

| Bug relatado | Veredito da revisão | Área dona |
|---|---|---|
| Boss aparece no início da fase | **A verificar** — a auditoria de Fases não achou trigger errado; o miniBoss de 0-1 tem `triggerX`. Possível já corrigido ou é percepção do boss "encaixado". Precisa teste em jogo. | Gameplay/Fases |
| Boss travado entre objetos | **Confirmado** — miniBoss de 0-1 nasce num vão de **140px** entre dois balcões `blocking`. | Fases (F1) |
| Árvores/plantas dentro de casa | **Confirmado** — 6 casos de `planta` em temas internos (apartamento/apto_boss). | Fases |
| Personagem humano caindo da tela | **Confirmado, mas é bug de física/patrulha, não de placement** — nenhum humano está sobre buraco; a patrulha anda para fora dos limites sem parede invisível. | Gameplay/Engenharia |

---

## 3. Roadmap consolidado por prioridade

Combinei os planos das 6 áreas em 3 níveis. A regra de ordenação: **primeiro o que está quebrado e o que o jogador vê primeiro; depois os padrões que destravam tudo; por último o volume de produção.**

### 🔴 NÍVEL 0 — Correção (faz o jogo parecer "bugado" hoje; esforço baixo, impacto imediato)

Pode virar 1–2 PRs pequenos e independentes.

| Item | Área | Arquivo-chave |
|---|---|---|
| Dash da Raya dá dano **na própria Raya** | Gameplay #1 (crítico) | `CollisionSetup.ts:61-103` |
| Dash aplica dano **todo frame** → bosses derretem | Gameplay #2 (crítico) | `CollisionSetup.ts:208-213` |
| Blink de invulnerabilidade dessincronizado dos i-frames | Gameplay #3 | `GameState.ts:48-60`, `Player.ts:164-177` |
| **LEVEL_0_1** (1ª fase): spike escondido, petisco preso, miniBoss encaixado, humanos sobre balcões | Fases F1 | `src/levels/World0.ts` |
| Decoração `placa` **sem textura** → render quebrado em 1-1/2-1/2-4 | Fases | `BootScene.ts` / `World1.ts`,`World2.ts` |
| Humano cai da tela (parede-limite de patrulha) | Gameplay/Eng | `HumanEnemy.ts` / bordas |
| CI **não roda testes** — deploy publica com testes quebrados | Governança G1 | `.github/workflows/` |
| 4 MP3 inexistentes → erros de decode no console | Áudio F2 | `BootScene.ts:12-15` |

### 🟡 NÍVEL 1 — Padrões/fundações (destravam todo o resto; esforço médio, altíssimo ROI)

| Item | Área | Entrega |
|---|---|---|
| **Design system**: `theme.ts` (paleta), fonte pixel, componente `Button`, transições de cena | Design (Fase 1) | Maior salto de qualidade percebida |
| **Style guide de arte**: fixar 1 densidade de pixel + paleta mestra + contorno (coordenar com a sessão de sprites em andamento) | Arte (Fase 0) | Pré-requisito de qualquer asset novo |
| **Master bus de áudio** + compressor/limiter (fim do clipping) | Áudio (Fase 1) | Ponto único de volume |
| Centralizar `SCORING`, endurecer `tsconfig` + ESLint/Prettier, tornar `PHYSICS` imutável | Governança G6/G9/G4 | Rede contra regressão |
| Reposicionar 14 itens presos + 8 inimigos sobrepostos a props | Fases (Fases 3–4) | Coleta/100% destravados |

### 🟢 NÍVEL 2 — Feel, profundidade e produção (esforço maior, alto impacto)

| Item | Área |
|---|---|
| Aceleração/atrito + gravidade assimétrica + alargar counter-windows + knockback/hitstop | Gameplay (Fases 1–2) |
| Animar humanos e **bosses** (hoje estáticos); substituir cenário procedural por tileset/parallax reais | Arte (Fases 2–3) |
| Áudio real (BGM/SFX via PixelLab), sliders de volume, sons de UI/combate, ducking | Áudio (Fases 2–3) |
| Acessibilidade (colorblind, text-size, remap de teclas), responsividade, PauseScene | Design (Fases 2–3) |
| Cobertura de testes das cenas grandes + decompor `BootScene` (god-object 1452 LOC) | Governança G2/G3 |
| Scaling de dificuldade além de velocidade; teaching in-game de mecânicas | Gameplay (Fase 3) |

---

## 4. Ferramentas disponíveis neste ambiente

- **PixelLab MCP** — geração de pixel-art coeso (`create_character`, `animate_character`, `create_sidescroller_tileset`, `create_map_object`) e **áudio real** (`create_music`, `make_music_loop`, `create_sound_effect`). Recomendado para os Níveis 1–2 de Arte e Áudio. **Nada gerado ainda — consome créditos e precisa de aprovação do dono.**
- Script de auditoria de fases (descartável, no scratchpad) pode virar `npm run lint:levels` no CI para impedir que itens voltem a ser colocados dentro de props.

---

## 5. Recomendação de sequência

```
NÍVEL 0 (bugs + CI)  ──► jogo deixa de parecer quebrado; trava regressões
        │
        ▼
NÍVEL 1 (padrões)    ──► design system + style guide + master bus + lint
        │                (destrava produção coesa em arte/áudio/UI)
        ▼
NÍVEL 2 (produção)   ──► feel, animações, áudio real, acessibilidade, cobertura
```

**Primeiro passo único e barato de maior retorno:** o pacote do Nível 0 — os 2 bugs críticos de dash + a fase 0-1 + o CI. Resolve a maior parte da sensação de "abaixo do mercado" na primeira impressão, com baixo risco.
