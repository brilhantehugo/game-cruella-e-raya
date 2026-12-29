import { test, expect } from '@playwright/test'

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

test('jogo carrega sem erros de console', async ({ page }) => {
  const errors: string[] = []

  page.on('console', msg => {
    if (msg.type() === 'error' && !isBenign(msg.text())) errors.push(msg.text())
  })
  page.on('pageerror', err => {
    if (!isBenign(err.message)) errors.push(err.message)
  })

  await page.goto('/')
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 10_000 })
  await page.waitForTimeout(3_000) // aguarda boot + preload completar

  expect(errors, `Erros de console detectados:\n${errors.join('\n')}`).toHaveLength(0)
  await page.screenshot({ path: 'tests/e2e/screenshots/01-boot.png' })
})
