let scanHistory = [] // Em memória durante a sessão

export async function POST(request) {
  try {
    const { results } = await request.json()

    if (!Array.isArray(results) || results.length === 0) {
      return Response.json({ error: 'Nenhum resultado' }, { status: 400 })
    }

    // Salva em memória com timestamp
    const scanRecord = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      results: results,
      count: results.length,
      live: results.filter(r => r.status === 'LIVE').length,
      die: results.filter(r => r.status === 'DIE').length,
      error: results.filter(r => r.status === 'ERROR').length,
    }

    scanHistory.unshift(scanRecord) // Adiciona no início

    // Mantém apenas os últimos 20 scans
    if (scanHistory.length > 20) {
      scanHistory = scanHistory.slice(0, 20)
    }

    console.log(`📊 Scan #${scanRecord.id}: ${scanRecord.live} LIVE, ${scanRecord.die} DIE, ${scanRecord.error} ERROR`)

    return Response.json({
      success: true,
      scan_id: scanRecord.id,
      message: 'Histórico salvo',
    })
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
}

export async function GET(request) {
  try {
    const stats = {
      total_scans: scanHistory.length,
      total_cards: scanHistory.reduce((sum, s) => sum + s.count, 0),
      total_live: scanHistory.reduce((sum, s) => sum + s.live, 0),
      total_die: scanHistory.reduce((sum, s) => sum + s.die, 0),
      total_error: scanHistory.reduce((sum, s) => sum + s.error, 0),
      scans: scanHistory,
    }

    return Response.json(stats)
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
}
