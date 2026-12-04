'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function ValidarManualPage() {
  const [cards, setCards] = useState('')
  const [cookies, setCookies] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')

  const handleValidate = async (e) => {
    e.preventDefault()
    setError('')
    setResults([])
    setProgress('Iniciando validação...')

    try {
      if (!cards.trim()) {
        throw new Error('Cole os cartões para continuar')
      }

      if (!cookies.trim()) {
        throw new Error('Cole os cookies para continuar')
      }

      const cardList = cards
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))

      let cookieObj
      try {
        cookieObj = JSON.parse(cookies)
      } catch {
        throw new Error('Cookies devem ser um JSON válido')
      }

      setLoading(true)
      setProgress('Enviando dados para validação...')

      const response = await fetch('/api/validar-manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cards: cardList,
          cookies: cookieObj,
        }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || `HTTP ${response.status}`)
      }

      const data = await response.json()
      setResults(data.results || [])
      setProgress('')

      const stats = {
        total: data.results.length,
        live: data.results.filter((r) => r.status === 'LIVE').length,
        die: data.results.filter((r) => r.status === 'DIE').length,
        error: data.results.filter((r) => r.status === 'ERROR').length,
      }

      console.log('✓ Validação concluída:', stats)
    } catch (err) {
      setError(err.message)
      setProgress('')
    } finally {
      setLoading(false)
    }
  }

  const stats = {
    total: results.length,
    live: results.filter((r) => r.status === 'LIVE').length,
    die: results.filter((r) => r.status === 'DIE').length,
    error: results.filter((r) => r.status === 'ERROR').length,
  }

  const downloadJSON = () => {
    const json = JSON.stringify(results, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `validacao-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <main>
      <div className="header">
        <h1>🔄 Validação Manual de Cartões</h1>
        <p>Validar cartões via browser automático (sem bloqueio de servidor)</p>
        <div style={{ marginTop: '1rem' }}>
          <Link
            href="/"
            style={{
              display: 'inline-block',
              padding: '0.5rem 1rem',
              background: '#3b82f6',
              color: 'white',
              borderRadius: '4px',
              textDecoration: 'none',
              fontSize: '0.9rem',
            }}
          >
            ← Voltar ao Dashboard
          </Link>
        </div>
      </div>

      <div className="container">
        <div className="card">
          <h2>⚙️ Configuração</h2>
          <form onSubmit={handleValidate}>
            {/* Cartões */}
            <div className="form-group">
              <label>Cartões (um por linha):</label>
              <textarea
                value={cards}
                onChange={(e) => setCards(e.target.value)}
                placeholder={'4111111111111111|12|2025|123\n5555555555554444|06|2026|456'}
                style={{ minHeight: '100px' }}
                disabled={loading}
              />
              <small style={{ color: '#94a3b8' }}>Formato: numero|mes|ano|cvv</small>
            </div>

            {/* Cookies */}
            <div className="form-group">
              <label>Cookies (JSON):</label>
              <textarea
                value={cookies}
                onChange={(e) => setCookies(e.target.value)}
                placeholder={'{"PHPSESSID": "abc123", "dataservices_customer_id": "xyz789"}'}
                style={{ minHeight: '80px' }}
                disabled={loading}
              />
              <small style={{ color: '#94a3b8' }}>
                Cole como JSON (pegue de /cookies)
              </small>
            </div>

            <button type="submit" disabled={loading} style={{ width: '100%' }}>
              {loading ? (
                <>
                  <span className="spinner"></span>Validando...
                </>
              ) : (
                '▶ Iniciar Validação'
              )}
            </button>
          </form>

          {progress && (
            <div className="success-message" style={{ marginTop: '1rem' }}>
              ⏳ {progress}
            </div>
          )}

          {error && (
            <div className="error-message" style={{ marginTop: '1rem' }}>
              ❌ {error}
            </div>
          )}
        </div>

        {results.length > 0 && (
          <>
            <div className="card">
              <h2>📊 Resumo</h2>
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
                <div className="stat-box">
                  <div className="number" style={{ color: '#f59e0b' }}>
                    {stats.error}
                  </div>
                  <div className="label">ERRO</div>
                </div>
              </div>
              <button onClick={downloadJSON} style={{ width: '100%', marginTop: '1rem' }}>
                ⬇ Baixar JSON
              </button>
            </div>

            <div className="card results-section">
              <h2>📋 Resultados Detalhados</h2>
              <table className="results-table">
                <thead>
                  <tr>
                    <th>Cartão</th>
                    <th>Status</th>
                    <th>Mensagem</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                        {result.cartao}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
