let storedCookies = {}

export async function POST(request) {
  try {
    const body = await request.json()
    const { cookies } = body

    console.log('📥 Recebido:', Object.keys(cookies).length, 'cookies')
    console.log('Debug - primeiros cookies:', Object.keys(cookies).slice(0, 5))

    if (!cookies || typeof cookies !== 'object' || Object.keys(cookies).length === 0) {
      console.error('❌ Cookies vazios')
      return Response.json(
        { error: 'Cookies vazios ou formato inválido' },
        { status: 400 }
      )
    }

    // Validar cada cookie
    for (const [key, value] of Object.entries(cookies)) {
      if (typeof value !== 'string') {
        console.error(`❌ Cookie "${key}" não é string:`, typeof value, value)
        return Response.json(
          { error: `Cookie "${key}" tem tipo inválido: ${typeof value}` },
          { status: 400 }
        )
      }
      if (value.length > 10000) {
        console.warn(`⚠️  Cookie "${key}" muito grande (${value.length} bytes)`)
      }
    }

    // Armazena em memória
    storedCookies = { ...cookies }

    // Também tenta salvar em processo env (pode não funcionar em produção)
    try {
      const jsonStr = JSON.stringify(cookies)
      console.log(`💾 JSON.stringify OK (${jsonStr.length} bytes)`)
      process.env.SURYADENTAL_COOKIES = jsonStr
    } catch (e) {
      console.log('⚠️  Não conseguiu salvar em process.env (normal em serverless):', e.message)
    }

    console.log('✅ Salvou', Object.keys(storedCookies).length, 'cookies em memória')

    return Response.json({
      success: true,
      count: Object.keys(storedCookies).length,
      message: 'Cookies salvos com sucesso',
      cookieNames: Object.keys(storedCookies).slice(0, 5),
    })
  } catch (error) {
    console.error('❌ Erro capturado:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    })
    return Response.json(
      {
        error: `Erro ao processar: ${error.message}`,
        type: error.name,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

export async function GET(request) {
  const count = Object.keys(storedCookies).length
  console.log('🔍 Checando: tem', count, 'cookies')

  return Response.json({
    configured: count > 0,
    count: count,
    sample: count > 0 ? Object.keys(storedCookies)[0] : null
  })
}
