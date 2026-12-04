let storedCookies = {}

export async function POST(request) {
  try {
    const body = await request.json()
    const { cookies } = body

    console.log('📥 Recebido:', Object.keys(cookies).length, 'cookies')

    if (!cookies || typeof cookies !== 'object' || Object.keys(cookies).length === 0) {
      console.error('❌ Cookies vazios')
      return Response.json(
        { error: 'Cookies vazios ou formato inválido' },
        { status: 400 }
      )
    }

    // Armazena em memória
    storedCookies = { ...cookies }

    // Também tenta salvar em processo env (pode não funcionar em produção)
    try {
      process.env.SURYADENTAL_COOKIES = JSON.stringify(cookies)
    } catch (e) {
      console.log('⚠️  Não conseguiu salvar em process.env (normal em serverless)')
    }

    console.log('✅ Salvou', Object.keys(storedCookies).length, 'cookies em memória')

    return Response.json({
      success: true,
      count: Object.keys(storedCookies).length,
      message: 'Cookies salvos com sucesso',
      cookieNames: Object.keys(storedCookies).slice(0, 5), // mostra primeiros 5
    })
  } catch (error) {
    console.error('❌ Erro:', error.message)
    return Response.json(
      { error: `Erro ao processar: ${error.message}` },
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
