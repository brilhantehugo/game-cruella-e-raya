import { test, expect, Page } from '@playwright/test'

/**
 * Ruído de ambiente do Chromium headless (swiftshader/sem codec de áudio),
 * não erros do jogo. Filtramos para o smoke test não dar falso-positivo.
 */
function isBenign(text: string): boolean {
  return (
    text.includes('decoding audio') ||
    text.includes('Failed to process file') ||
    text.includes('Unable to decode audio') ||
    text.includes('Framebuffer') ||      // WebGL em headless/swiftshader
    text.includes('WebGL')
  )
}

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = []
  page.on('console', msg => {
    if (msg.type() === 'error' && !isBenign(msg.text())) errors.push(msg.text())
  })
  page.on('pageerror', err => {
    if (!isBenign(err.message)) errors.push(err.message)
  })
  return errors
}

async function screenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `tests/e2e/screenshots/${name}.png` })
}

test('gameplay smoke — boot → movimento → ataque → troca', async ({ page }) => {
  const errors = await collectErrors(page)

  // 1. Abrir o jogo e aguardar canvas
  await page.goto('/')
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 10_000 })
  await page.waitForTimeout(2_000)
  await screenshot(page, '01-boot')

  // 2. Avançar intro/menu (3× Enter para passar telas iniciais)
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Enter')
    await page.waitForTimeout(2_000)
  }
  await screenshot(page, '02-menu')

  // 3. Aguardar fase carregar (loading + spawn de entidades)
  await page.waitForTimeout(3_000)
  await screenshot(page, '03-fase-carregada')

  // 4. Mover jogador para a direita por 2 segundos
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(2_000)
  await page.keyboard.up('ArrowRight')
  await screenshot(page, '04-player-movendo')

  // 5. Pular (ESPAÇO = pulo duplo) e usar habilidade (SHIFT = dash/latido)
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)
  await page.keyboard.press('Shift')
  await page.waitForTimeout(500)
  await screenshot(page, '05-pulo-habilidade')

  // 6. Trocar personagem (TAB = troca Raya ↔ Cruella)
  await page.keyboard.press('Tab')
  await page.waitForTimeout(500)
  await screenshot(page, '06-troca-personagem')

  // 7. Verificação final — nenhum erro durante toda a sessão
  expect(errors, `Erros detectados durante gameplay:\n${errors.join('\n')}`).toHaveLength(0)
})
