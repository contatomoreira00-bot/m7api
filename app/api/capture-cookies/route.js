let storedCookies = null

export async function POST(request) {
  try {
    const body = await request.json()
    const { cookies } = body

    if (!cookies || typeof cookies !== 'object' || Object.keys(cookies).length === 0) {
      return Response.json(
        { error: 'Cookies vazios ou formato inválido' },
        { status: 400 }
      )
    }

    // Armazena em memória (para esta sessão)
    storedCookies = cookies
    process.env.SURYADENTAL_COOKIES = JSON.stringify(cookies)

    return Response.json({
      success: true,
      count: Object.keys(cookies).length,
      message: 'Cookies salvos com sucesso',
    })
  } catch (error) {
    return Response.json(
      { error: `Erro ao processar: ${error.message}` },
      { status: 500 }
    )
  }
}

export async function GET(request) {
  return Response.json({
    stored: storedCookies ? Object.keys(storedCookies).length : 0,
  })
}
