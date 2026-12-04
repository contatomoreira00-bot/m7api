'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function Home() {
  const [cards, setCards] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [uploadMethod, setUploadMethod] = useState('paste')
  const [cookiesConfigured, setCookiesConfigured] = useState(false)

  // Verifica se cookies estão configurados
  const checkCookies = async () => {
    try {
      const response = await fetch('/api/check-cookies')
      const data = await response.json()
      setCookiesConfigured(data.configured)
    } catch (err) {
      setCookiesConfigured(false)
    }
  }

  // Verifica ao carregar
  useState(() => {
    checkCookies()
  }, [])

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

    setLoading(true)

    try {
      const response = await fetch('/api/pagarme_scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cards: cardList }),
      })

      if (!response.ok) {
        throw new Error(`Erro: ${response.statusText}`)
      }

      const data = await response.json()
      setResults(data.results || [])

      if (data.results && data.results.length > 0) {
        setCards('')
      }
    } catch (err) {
      setError(`Erro na validação: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result
      if (typeof content === 'string') {
        setCards(content)
      }
    }
    reader.readAsText(file)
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
            fontWeight: '500'
          }}>
            {cookiesConfigured ? '✓ Cookies Configurados' : '⚠️ Configurar Cookies'}
          </Link>
        </div>
      </div>

      <div className="container">
        <div className="card">
          <h2>📤 Inserir Cartões</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Método:</label>
              <select
                value={uploadMethod}
                onChange={(e) => setUploadMethod(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #475569',
                  borderRadius: '6px',
                  background: '#0f172a',
                  color: '#e2e8f0',
                }}
              >
                <option value="paste">Colar Cartões</option>
                <option value="file">Upload CSV/TXT</option>
              </select>
            </div>

            {uploadMethod === 'paste' ? (
              <div className="form-group">
                <label>Cartões (um por linha, formato: número|mês|ano|cvv):</label>
                <textarea
                  value={cards}
                  onChange={(e) => setCards(e.target.value)}
                  placeholder="4111111111111111|12|2025|123&#10;5555555555554444|06|2026|456"
                />
              </div>
            ) : (
              <div className="form-group">
                <label>Selecione arquivo:</label>
                <input type="file" onChange={handleFileUpload} accept=".csv,.txt" />
              </div>
            )}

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
              <button onClick={downloadResults} style={{ width: '100%' }}>
                ⬇ Baixar CSV
              </button>
              <div className="success-message" style={{ marginTop: '1rem' }}>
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
