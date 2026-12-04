'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function Home() {
  const [cards, setCards] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cookiesConfigured, setCookiesConfigured] = useState(false)

  useEffect(() => {
    checkCookies()
  }, [])

  const getSavedCookies = () => {
    try {
      const cookies = JSON.parse(localStorage.getItem('suryadental_cookies') || 'null')
      return cookies && Object.keys(cookies).length > 0 ? cookies : null
    } catch {
      return null
    }
  }

  const getSavedProxy = () => {
    try {
      const proxy = localStorage.getItem('suryadental_proxy')
      return proxy || null
    } catch {
      return null
    }
  }

  const checkCookies = () => {
    setCookiesConfigured(getSavedCookies() !== null)
  }

  const parseCards = (input) => {
    return input
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setResults([])

    if (!cards.trim()) {
      setError('Por favor, insira cartões para validar')
      return
    }

    const cardList = parseCards(cards)
    if (cardList.length === 0) {
      setError('Nenhum cartão válido encontrado')
      return
    }

    if (cardList.length > 100) {
      setError('Máximo de 100 cartões por requisição')
      return
    }

    const cookies = getSavedCookies()
    if (!cookies) {
      setError('Cookies não configurados. Configure em /cookies')
      return
    }

    const proxy = getSavedProxy()

    setLoading(true)

    try {
      const response = await fetch('/api/pagarme_scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cards: cardList, cookies, proxy }),
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.error || `HTTP ${response.status}`)
      }

      const data = await response.json()
      const scanResults = data.results || []

      setResults(scanResults)

      // Salva no localStorage
      saveToLocalStorage(scanResults)

      if (scanResults.length > 0) {
        setCards('')
      }
    } catch (err) {
      setError(`Erro na validação: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const saveToLocalStorage = (scanResults) => {
    try {
      const history = JSON.parse(localStorage.getItem('scan_history') || '[]')

      const newScan = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        results: scanResults,
        count: scanResults.length,
        live: scanResults.filter(r => r.status === 'LIVE').length,
        die: scanResults.filter(r => r.status === 'DIE').length,
        error: scanResults.filter(r => r.status === 'ERROR').length,
      }

      history.unshift(newScan)
      localStorage.setItem('scan_history', JSON.stringify(history.slice(0, 100))) // Mantém últimos 100

      console.log('✅ Salvo no localStorage')
    } catch (err) {
      console.error('Erro ao salvar:', err)
    }
  }

  const stats = {
    total: results.length,
    live: results.filter((r) => r.status === 'LIVE').length,
    die: results.filter((r) => r.status === 'DIE').length,
    error: results.filter((r) => r.status === 'ERROR').length,
  }

  const downloadResults = () => {
    const csv = [
      ['Cartão', 'Status', 'Mensagem', 'Tempo (ms)'].join(','),
      ...results.map((r) =>
        [
          r.linha,
          r.status,
          `"${r.mensagem || ''}"`,
          r.tempo_ms || '',
        ].join(',')
      ),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `resultados-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <main>
      <div className="header">
        <h1>🎯 ProjectZ M7 API</h1>
        <p>Dashboard de Validação de Cartões</p>
        <div style={{ marginTop: '1rem' }}>
          <Link href="/cookies" style={{
            display: 'inline-block',
            padding: '0.5rem 1rem',
            background: cookiesConfigured ? '#10b981' : '#ef4444',
            color: 'white',
            borderRadius: '4px',
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: '500',
            marginRight: '1rem'
          }}>
            {cookiesConfigured ? '✓ Cookies Configurados' : '⚠️ Configurar Cookies'}
          </Link>
          <Link href="/dashboard" style={{
            display: 'inline-block',
            padding: '0.5rem 1rem',
            background: '#3b82f6',
            color: 'white',
            borderRadius: '4px',
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: '500'
          }}>
            📊 Ver Histórico
          </Link>
        </div>
      </div>

      <div className="container">
        <div className="card">
          <h2>📤 Inserir Cartões</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Cartões (um por linha, formato: número|mês|ano|cvv):</label>
              <textarea
                value={cards}
                onChange={(e) => setCards(e.target.value)}
                placeholder="4111111111111111|12|2025|123&#10;5555555555554444|06|2026|456"
              />
            </div>

            <button type="submit" disabled={loading || !cookiesConfigured}>
              {loading ? (
                <>
                  <span className="spinner"></span>Validando...
                </>
              ) : !cookiesConfigured ? (
                '⚠️ Configure Cookies Primeiro'
              ) : (
                '▶ Validar Cartões'
              )}
            </button>
          </form>

          {error && <div className="error-message">{error}</div>}
        </div>

        <div className="card">
          <h2>📊 Resumo</h2>
          {results.length > 0 ? (
            <>
              <div className="stats">
                <div className="stat-box">
                  <div className="number">{stats.total}</div>
                  <div className="label">Total</div>
                </div>
                <div className="stat-box">
                  <div className="number" style={{ color: '#10b981' }}>
                    {stats.live}
                  </div>
                  <div className="label">LIVE</div>
                </div>
                <div className="stat-box">
                  <div className="number" style={{ color: '#ef4444' }}>
                    {stats.die}
                  </div>
                  <div className="label">DIE</div>
                </div>
              </div>
              <button onClick={downloadResults} style={{ width: '100%', marginBottom: '1rem' }}>
                ⬇ Baixar CSV
              </button>
              <div className="success-message">
                ✓ {stats.live} cartões válidos encontrados
              </div>
            </>
          ) : (
            <p style={{ color: '#94a3b8' }}>
              Envie cartões para ver o resumo dos resultados
            </p>
          )}
        </div>
      </div>

      {results.length > 0 && (
        <div className="card results-section">
          <h2>📋 Resultados Detalhados</h2>
          <table className="results-table">
            <thead>
              <tr>
                <th>Cartão</th>
                <th>Status</th>
                <th>Mensagem</th>
                <th>Tempo (ms)</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result, idx) => (
                <tr key={idx}>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                    {result.linha}
                  </td>
                  <td>
                    <span
                      className={`status-badge status-${result.status.toLowerCase()}`}
                    >
                      {result.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
                    {result.mensagem}
                  </td>
                  <td style={{ textAlign: 'center' }}>{result.tempo_ms}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
