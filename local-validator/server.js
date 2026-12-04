const path = require('path')
const fs = require('fs')
const express = require('express')
const { chromium } = require('playwright')
const { checkLoggedIn, openAndFillCardForm, submitCardForm } = require('./validator-core')

const PORT = process.env.PORT || 3001
const PROFILE_DIR = path.join(__dirname, '.browser-profile')

const app = express()
app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))

let context = null
let page = null

const state = {
  status: 'idle', // idle | opening | need_login | processing | need_captcha | done | error
  cards: [],
  index: 0,
  results: [],
  message: '',
}

function publicState() {
  return {
    status: state.status,
    total: state.cards.length,
    index: state.index,
    currentCard: state.cards[state.index] || null,
    results: state.results,
    message: state.message,
  }
}

async function ensureBrowser() {
  if (context) return
  context = await chromium.launchPersistentContext(PROFILE_DIR, { headless: false })
  page = context.pages()[0] || (await context.newPage())
}

async function advanceToNextCard() {
  if (state.index >= state.cards.length) {
    state.status = 'done'
    state.message = 'Todos os cartões foram processados.'
    return
  }

  try {
    await openAndFillCardForm(page, state.cards[state.index])
    state.status = 'need_captcha'
    state.message = 'Resolva o reCAPTCHA na janela do navegador e depois clique em "Já resolvi o captcha".'
  } catch (err) {
    state.results.push({ cartao: state.cards[state.index], status: 'ERROR', mensagem: err.message })
    state.index += 1
    await advanceToNextCard()
  }
}

app.get('/api/status', (req, res) => {
  res.json(publicState())
})

app.post('/api/start', async (req, res) => {
  try {
    const { cards } = req.body || {}
    if (!Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ error: 'Lista de cartões vazia' })
    }

    state.cards = cards
    state.index = 0
    state.results = []
    state.status = 'opening'
    state.message = 'Abrindo navegador...'
    res.json(publicState())

    await ensureBrowser()

    const loggedIn = await checkLoggedIn(page)
    if (!loggedIn) {
      state.status = 'need_login'
      state.message = 'Faça login na janela do navegador que abriu e depois clique em "Já fiz login".'
      return
    }

    await advanceToNextCard()
  } catch (err) {
    state.status = 'error'
    state.message = err.message
  }
})

app.post('/api/confirm-login', async (req, res) => {
  res.json(publicState())
  try {
    await advanceToNextCard()
  } catch (err) {
    state.status = 'error'
    state.message = err.message
  }
})

app.post('/api/confirm-captcha', async (req, res) => {
  res.json(publicState())
  try {
    const result = await submitCardForm(page)
    state.results.push({ cartao: state.cards[state.index], ...result })
    state.index += 1
    await advanceToNextCard()
  } catch (err) {
    state.results.push({ cartao: state.cards[state.index], status: 'ERROR', mensagem: err.message })
    state.index += 1
    await advanceToNextCard()
  }
})

app.post('/api/skip-card', async (req, res) => {
  res.json(publicState())
  state.results.push({ cartao: state.cards[state.index], status: 'ERROR', mensagem: 'Pulado manualmente' })
  state.index += 1
  await advanceToNextCard()
})

app.get('/api/download', (req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="resultados.json"')
  res.json(state.results)
})

process.on('SIGINT', async () => {
  if (context) await context.close()
  process.exit(0)
})

app.listen(PORT, () => {
  console.log(`\n✅ Validador Manual rodando em http://localhost:${PORT}\n`)
})
