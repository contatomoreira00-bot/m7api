#!/usr/bin/env node

/**
 * Script de validação manual de cartões via browser automático
 * Roda localmente, no navegador real — sem bloqueios de IP de servidor
 *
 * Fluxo (baseado em suryadental.com.br/account/cards):
 *   1. Abre /account/cards com seus cookies
 *   2. Clica em "Adicionar novo cartão"
 *   3. Preenche o modal: Número, Nome, Validade, CVV
 *   4. Pausa para você resolver o reCAPTCHA manualmente
 *   5. Clica em "Adicionar cartão"
 *   6. Captura o resultado
 *
 * Uso: node validate-cards-manual.js
 */

const fs = require('fs')
const readline = require('readline')
const { chromium } = require('playwright')

const CARDS_URL = 'https://www.suryadental.com.br/account/cards'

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

// Mesmo parser usado em app/cookies/page.jsx: aceita JSON, ou a tabela colada
// do DevTools (Application > Cookies), onde um cookie pode aparecer como
// "Nome" sozinho seguido de domain/expires/httpOnly/path/samesite/secure/value
// nas linhas seguintes.
function parseCookiesText(input) {
  try {
    const json = JSON.parse(input)
    if (typeof json === 'object' && json !== null && !Array.isArray(json) && Object.keys(json).length > 0) {
      return json
    }
  } catch {}

  const cookies = {}
  const META_KEYS = new Set(['domain', 'expires', 'httponly', 'path', 'samesite', 'secure', 'value'])
  const stripQuotes = (v) => v.trim().replace(/^(["'])(.*)\1$/, '$2')

  let pendingName = null

  for (const rawLine of input.split('\n')) {
    const trimmed = rawLine.trim()
    if (!trimmed) continue

    let key = null
    let value = ''

    const tabMatch = trimmed.match(/^([^\t]+)\t+(.*)$/)
    const spaceMatch = !tabMatch && trimmed.match(/^(\S+)\s{2,}(.+)$/)
    const equalMatch = !tabMatch && !spaceMatch && trimmed.match(/^([^=]+)=(.+)$/)

    if (tabMatch) {
      key = tabMatch[1].trim()
      value = tabMatch[2].trim()
    } else if (spaceMatch) {
      key = spaceMatch[1].trim()
      value = spaceMatch[2].trim()
    } else if (equalMatch) {
      key = equalMatch[1].trim()
      value = decodeURIComponent(equalMatch[2].trim())
    } else {
      key = trimmed
      value = ''
    }

    const keyLower = key.toLowerCase()

    if (META_KEYS.has(keyLower)) {
      if (keyLower === 'value' && pendingName) {
        cookies[pendingName] = stripQuotes(value)
        pendingName = null
      }
      continue
    }

    if (!value) {
      pendingName = key
      continue
    }

    cookies[key] = stripQuotes(value)
    pendingName = null
  }

  return Object.keys(cookies).length > 0 ? cookies : null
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

  const cookiesInput = await readMultilineInput(
    '\n2. Cole os cookies — tanto JSON quanto a tabela copiada do DevTools\n' +
    '   (Application > Cookies) funcionam. Pressione Enter numa linha em\n' +
    '   branco quando terminar:'
  )
  const cookies = parseCookiesText(cookiesInput)
  if (!cookies) {
    console.log('❌ Não consegui reconhecer os cookies colados')
    rl.close()
    process.exit(1)
  }
  console.log(`✓ ${Object.keys(cookies).length} cookies reconhecidos (${Object.keys(cookies).slice(0, 5).join(', ')}...)`)

  rl.close()

  console.log('\n⏳ Abrindo navegador (visível, para você resolver o reCAPTCHA)...')
  const browser = await chromium.launch({ headless: false })
  const context = await browser.newContext()
  const page = await context.newPage()

  if (cookies && Object.keys(cookies).length > 0) {
    const cookieObjects = Object.entries(cookies).map(([name, value]) => ({
      name,
      value,
      domain: '.suryadental.com.br',
      path: '/',
    }))
    await context.addCookies(cookieObjects)
  }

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
    await browser.close()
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
