const CARDS_URL = 'https://www.suryadental.com.br/account/cards'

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

async function fillFieldByLabel(page, labelText, value) {
  try {
    const field = page.getByLabel(labelText, { exact: false })
    if ((await field.count()) > 0) {
      await field.first().fill(value)
      return
    }
  } catch {}

  const fallback = page.locator(`text="${labelText}"`).locator('xpath=following::input[1]')
  await fallback.fill(value, { timeout: 5000 })
}

// Preenche o formulário e abre o modal com o reCAPTCHA visível.
// Para antes de clicar em "Adicionar cartão", para o chamador pausar e
// pedir para o usuário resolver o captcha.
async function openAndFillCardForm(page, cardLine) {
  const [numero, mes, anoRaw, cvv] = cardLine.split('|').map((s) => s.trim())
  const ano = anoRaw.length === 2 ? anoRaw : anoRaw.slice(-2)

  await page.goto(CARDS_URL, { waitUntil: 'networkidle', timeout: 30000 })
  await page.getByText('Adicionar novo cartão', { exact: false }).first().click()
  await page.getByText('Adicionar cartão de crédito', { exact: false }).waitFor({ timeout: 10000 })

  await fillFieldByLabel(page, 'Número do cartão', numero)
  await fillFieldByLabel(page, 'Nome impresso no cartão', 'CARD HOLDER')
  await fillFieldByLabel(page, 'Validade', `${mes}/${ano}`)
  await fillFieldByLabel(page, 'CVV', cvv)
}

// Chamado depois que o usuário confirma que resolveu o reCAPTCHA.
// Clica em "Adicionar cartão" e captura o resultado.
async function submitCardForm(page) {
  await page.getByRole('button', { name: 'Adicionar cartão' }).click()
  await page.waitForTimeout(3000)

  const modalStillOpen = await page
    .getByText('Adicionar cartão de crédito', { exact: false })
    .isVisible()
    .catch(() => false)

  if (!modalStillOpen) {
    await page.waitForTimeout(1000)
    const listText = await page.textContent('body').catch(() => '')
    if (!listText.toLowerCase().includes('nenhum cartão')) {
      return { status: 'LIVE', mensagem: 'Cartão adicionado com sucesso' }
    }
    return { status: 'UNKNOWN', mensagem: 'Modal fechou mas não confirmei o cartão na lista' }
  }

  const bodyText = await page.textContent('body').catch(() => '')
  const errorMsg =
    (await page
      .locator('[class*="error"], [class*="erro"], [role="alert"]')
      .first()
      .textContent()
      .catch(() => null)) || bodyText.slice(0, 200)

  return { status: 'DIE', mensagem: `Recusado: ${errorMsg.trim().slice(0, 150)}` }
}

module.exports = { CARDS_URL, checkLoggedIn, openAndFillCardForm, submitCardForm }
