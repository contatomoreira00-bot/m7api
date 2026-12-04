#!/usr/bin/env node

/**
 * Script de validação manual de cartões via browser automático
 * Roda localmente, no navegador real — sem bloqueios de IP de servidor
 *
 * Fluxo (baseado em suryadental.com.br/account/cards):
 *   1. Abre o site e pausa para você fazer login manualmente
 *      (sem cookies: é o mesmo navegador onde você vai resolver o captcha,
 *      então fazer login nele é tão fácil quanto colar cookies)
 *   2. Para cada cartão: vai em /account/cards, clica em "Adicionar novo cartão"
 *   3. Preenche o modal: Número, Nome, Validade, CVV
 *   4. Pausa para você resolver o reCAPTCHA manualmente
 *   5. Clica em "Adicionar cartão"
 *   6. Captura o resultado
 *
 * Uso: node validate-cards-manual.js
 */

const fs = require('fs')
const path = require('path')
const readline = require('readline')
const { chromium } = require('playwright')

const CARDS_URL = 'https://www.suryadental.com.br/account/cards'
// Perfil persistente: guarda cookies/sessão em disco entre execuções do
// script, para não precisar logar de novo toda vez que rodar.
const PROFILE_DIR = path.join(__dirname, '.browser-profile')

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

function waitForEnter(prompt) {
  return new Promise((resolve) => {
    const rl2 = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl2.question(prompt, () => {
      rl2.close()
      resolve()
    })
  })
}

// Lê várias linhas do stdin até receber uma linha em branco (Enter duas vezes)
function readMultilineInput(prompt) {
  console.log(prompt)
  return new Promise((resolve) => {
    const lines = []
    const onLine = (line) => {
      if (line.trim() === '' && lines.length > 0) {
        rl.removeListener('line', onLine)
        resolve(lines.join('\n'))
        return
      }
      if (line.trim() !== '') lines.push(line)
    }
    rl.on('line', onLine)
  })
}

async function validateOneCard(page, cardLine) {
  const [numero, mes, anoRaw, cvv] = cardLine.split('|').map((s) => s.trim())
  const ano = anoRaw.length === 2 ? anoRaw : anoRaw.slice(-2)

  // Garante que está na página de cartões, com a lista carregada
  await page.goto(CARDS_URL, { waitUntil: 'networkidle', timeout: 30000 })

  // Clica em "Adicionar novo cartão" (abre o modal)
  await page.getByText('Adicionar novo cartão', { exact: false }).first().click()

  // Espera o modal "Adicionar cartão de crédito" aparecer
  await page.getByText('Adicionar cartão de crédito', { exact: false }).waitFor({ timeout: 10000 })

  // Preenche os campos do modal, pelo texto do label visível acima de cada input
  await fillFieldByLabel(page, 'Número do cartão', numero)
  await fillFieldByLabel(page, 'Nome impresso no cartão', 'CARD HOLDER')
  await fillFieldByLabel(page, 'Validade', `${mes}/${ano}`)
  await fillFieldByLabel(page, 'CVV', cvv)

  // reCAPTCHA: "Não sou um robô" — precisa de clique humano
  console.log('\n  ⚠️  Resolva o reCAPTCHA ("Não sou um robô") no navegador agora.')
  await waitForEnter('  Depois de resolver, pressione Enter aqui para continuar...\n')

  // Clica em "Adicionar cartão" (botão de submit do modal)
  await page.getByRole('button', { name: 'Adicionar cartão' }).click()

  // Aguarda o modal fechar (sucesso) ou uma mensagem de erro aparecer
  await page.waitForTimeout(3000)

  const modalStillOpen = await page
    .getByText('Adicionar cartão de crédito', { exact: false })
    .isVisible()
    .catch(() => false)

  const bodyText = await page.textContent('body').catch(() => '')

  if (!modalStillOpen) {
    // Modal fechou — confere se o cartão apareceu na lista
    await page.waitForTimeout(1000)
    const listText = await page.textContent('body').catch(() => '')
    if (listText.toLowerCase().includes('nenhum cartão') === false) {
      return { status: 'LIVE', mensagem: 'Cartão adicionado com sucesso' }
    }
    return { status: 'UNKNOWN', mensagem: 'Modal fechou mas não confirmei o cartão na lista' }
  }

  // Modal ainda aberto — provavelmente deu erro. Tenta capturar a mensagem.
  const errorMsg =
    (await page.locator('[class*="error"], [class*="erro"], [role="alert"]').first().textContent().catch(() => null)) ||
    bodyText.slice(0, 200)

  return { status: 'DIE', mensagem: `Recusado: ${errorMsg.trim().slice(0, 150)}` }
}

async function fillFieldByLabel(page, labelText, value) {
  // Estratégia 1: label associado via for/id (getByLabel)
  try {
    const field = page.getByLabel(labelText, { exact: false })
    if (await field.count() > 0) {
      await field.first().fill(value)
      return
    }
  } catch {}

  // Estratégia 2: texto do label seguido do input mais próximo (xpath)
  const fallback = page
    .locator(`text="${labelText}"`)
    .locator('xpath=following::input[1]')

  await fallback.fill(value, { timeout: 5000 })
}

async function checkLoggedIn(page) {
  try {
    await page.goto(CARDS_URL, { waitUntil: 'domcontentloaded', timeout: 30000 })
    const url = page.url()
    if (/login|signin|account\/login/i.test(url)) return false
    const hasCardsHeading = await page
      .getByText('Meus cartões', { exact: false })
      .isVisible()
      .catch(() => false)
    return hasCardsHeading
  } catch {
    return false
  }
}

async function main() {
  console.log('🚀 Validador Manual de Cartões — suryadental.com.br/account/cards')
  console.log('═'.repeat(60))

  const cardsInput = await readMultilineInput(
    '\n1. Cole os cartões (um por linha, formato: numero|mes|ano|cvv).\n' +
    '   Pressione Enter numa linha em branco quando terminar:'
  )
  const cards = cardsInput.trim().split('\n').filter((l) => l.trim())

  if (cards.length === 0) {
    console.log('❌ Nenhum cartão fornecido')
    rl.close()
    process.exit(1)
  }
  console.log(`\n✓ ${cards.length} cartão(ões) para validar`)

  console.log('\n⏳ Abrindo navegador (perfil salvo em .browser-profile/)...')
  const isFirstRun = !fs.existsSync(PROFILE_DIR)
  const context = await chromium.launchPersistentContext(PROFILE_DIR, { headless: false })
  const page = context.pages()[0] || (await context.newPage())

  const alreadyLoggedIn = await checkLoggedIn(page)

  if (!alreadyLoggedIn) {
    await page.goto('https://www.suryadental.com.br/', { waitUntil: 'domcontentloaded', timeout: 30000 })
    console.log('\n  👉 Faça login normalmente na janela do navegador que abriu.')
    console.log('     (da próxima vez que rodar o script, isso fica salvo e não será pedido de novo)')
    await waitForEnter('  Quando estiver logado, pressione Enter aqui para continuar...\n')
  } else {
    console.log('  ✓ Sessão salva reconhecida, login não é necessário.')
  }

  rl.close()

  const results = []

  try {
    for (let i = 0; i < cards.length; i++) {
      const cardLine = cards[i]
      console.log(`\n[${i + 1}/${cards.length}] Validando: ${cardLine}`)

      try {
        const result = await validateOneCard(page, cardLine)
        results.push({ cartao: cardLine, ...result })
        console.log(`  → ${result.status}: ${result.mensagem}`)
      } catch (err) {
        results.push({ cartao: cardLine, status: 'ERROR', mensagem: err.message })
        console.log(`  → ERROR: ${err.message}`)
      }
    }
  } finally {
    await context.close()
  }

  console.log('\n\n📊 RESULTADOS:')
  console.log('═'.repeat(60))

  const stats = {
    LIVE: results.filter((r) => r.status === 'LIVE').length,
    DIE: results.filter((r) => r.status === 'DIE').length,
    ERROR: results.filter((r) => r.status === 'ERROR' || r.status === 'UNKNOWN').length,
  }

  results.forEach((r) => {
    const icon = r.status === 'LIVE' ? '✓' : r.status === 'DIE' ? '✗' : '?'
    console.log(`${icon} ${r.cartao} | ${r.status} | ${r.mensagem}`)
  })

  console.log('\n' + '═'.repeat(60))
  console.log(`Total: ${results.length} | LIVE: ${stats.LIVE} | DIE: ${stats.DIE} | ERRO: ${stats.ERROR}`)

  const outputFile = `resultados-${Date.now()}.json`
  fs.writeFileSync(outputFile, JSON.stringify(results, null, 2))
  console.log(`\n📁 Resultados salvos em: ${outputFile}`)
}

main().catch((err) => {
  console.error('❌ Erro:', err)
  process.exit(1)
})
