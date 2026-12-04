export async function POST(request) {
  try {
    const { cards } = await request.json()

    if (!Array.isArray(cards) || cards.length === 0) {
      return Response.json(
        { error: 'cards deve ser array não vazio' },
        { status: 400 }
      )
    }

    if (cards.length > 100) {
      return Response.json(
        { error: 'máximo 100 cartões por requisição' },
        { status: 400 }
      )
    }

    // Validação inicial
    const cleanCards = cards.filter(c => typeof c === 'string' && c.trim())

    if (cleanCards.length === 0) {
      return Response.json(
        { error: 'nenhum cartão válido' },
        { status: 400 }
      )
    }

    // Simula processamento (integração real com Pagarme)
    // TODO: Integrar com backend/gateways/pagarme.py
    const results = cleanCards.map((card, idx) => {
      // Simula resposta (substitua com chamada real ao Pagarme)
      return {
        linha: card,
        status: idx % 2 === 0 ? 'LIVE' : 'DIE', // Exemplo
        mensagem: idx % 2 === 0 ? 'LIVE — cartão válido' : 'DIE — cartão recusado',
        tempo_ms: Math.random() * 2000,
      }
    })

    // Log para debug
    console.log(`✅ Processados ${results.length} cartões:`)
    results.forEach(r => {
      console.log(`   ${r.status}: ${r.linha.substring(0, 10)}...`)
    })

    return Response.json({
      success: true,
      count: results.length,
      results: results,
    })
  } catch (error) {
    console.error('❌ Erro:', error)
    return Response.json(
      { error: `Erro interno: ${error.message}` },
      { status: 500 }
    )
  }
}
