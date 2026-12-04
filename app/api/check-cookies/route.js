let storedCookies = {}

// Importa cookies do env se existirem (primeira inicialização)
function initCookies() {
  const envCookies = process.env.SURYADENTAL_COOKIES
  if (envCookies && Object.keys(storedCookies).length === 0) {
    try {
      storedCookies = JSON.parse(envCookies)
      console.log('📦 Carregou cookies do env')
    } catch (e) {
      console.log('⚠️  Não conseguiu carregar do env')
    }
  }
}

export async function GET(request) {
  initCookies()

  const count = Object.keys(storedCookies).length
  const configured = count > 0

  console.log('✓ Check:', { configured, count })

  if (configured) {
    return Response.json({
      configured: true,
      count: count,
      has: {
        PHPSESSID: 'PHPSESSID' in storedCookies,
        dataservices_customer_id: 'dataservices_customer_id' in storedCookies,
      }
    })
  }

  return Response.json({
    configured: false,
    count: 0,
  })
}

// Permite POST para sincronizar com capture-cookies
export async function POST(request) {
  try {
    const body = await request.json()
    const { cookies } = body

    if (cookies && typeof cookies === 'object' && Object.keys(cookies).length > 0) {
      storedCookies = { ...cookies }
      console.log('✅ Sincronizado:', Object.keys(storedCookies).length, 'cookies')

      return Response.json({
        configured: true,
        count: Object.keys(storedCookies).length,
      })
    }

    return Response.json({ configured: false, count: 0 }, { status: 400 })
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
}
