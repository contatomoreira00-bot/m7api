'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function DashboardPage() {
  const [history, setHistory] = useState([])
  const [stats, setStats] = useState(null)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = () => {
    try {
      const saved = localStorage.getItem('scan_history')
      const historyData = saved ? JSON.parse(saved) : []
      setHistory(historyData)

      const totalCards = historyData.reduce((sum, s) => sum + s.count, 0)
      const totalLive = historyData.reduce((sum, s) => sum + s.live, 0)
      const totalDie = historyData.reduce((sum, s) => sum + s.die, 0)
      const totalError = historyData.reduce((sum, s) => sum + s.error, 0)

      setStats({
        total_scans: historyData.length,
        total_cards: totalCards,
        total_live: totalLive,
        total_die: totalDie,
        total_error: totalError,
      })
    } catch (err) {
      console.error('Erro:', err)
    }
  }

  const clearHistory = () => {
    if (confirm('Limpar histórico?')) {
      localStorage.removeItem('scan_history')
      window.location.reload()
    }
  }

  const exportHistory = () => {
    const json = JSON.stringify(history, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `historico-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }

  if (!stats || stats.total_scans === 0) {
    return (
      <main style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>📊 Dashboard</h1>
        <p style={{ color: '#94a3b8' }}>Nenhum scan realizado ainda</p>
        <Link href="/" style={{
          display: 'inline-block',
          marginTop: '1rem',
          padding: '0.75rem 1.5rem',
          background: '#3b82f6',
          color: 'white',
          borderRadius: '6px',
          textDecoration: 'none',
        }}>
          ← Voltar
        </Link>
      </main>
    )
  }

  const livePercent = stats.total_cards > 0 ? Math.round((stats.total_live / stats.total_cards) * 100) : 0

  return (
    <main>
      <div className="header">
        <h1>📊 Histórico de Scans</h1>
        <p>Dados salvos no navegador (localStorage)</p>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
          <div style={{ textAlign: 'center', padding: '1rem', background: '#0f172a', borderRadius: '6px' }}>
            <div style={{ fontSize: '2rem', color: '#3b82f6', fontWeight: 'bold' }}>
              {stats.total_scans}
            </div>
            <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Scans</div>
          </div>
          <div style={{ textAlign: 'center', padding: '1rem', background: '#0f172a', borderRadius: '6px' }}>
            <div style={{ fontSize: '2rem', color: '#10b981', fontWeight: 'bold' }}>
              {stats.total_live}
            </div>
            <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>LIVE ({livePercent}%)</div>
          </div>
          <div style={{ textAlign: 'center', padding: '1rem', background: '#0f172a', borderRadius: '6px' }}>
            <div style={{ fontSize: '2rem', color: '#ef4444', fontWeight: 'bold' }}>
              {stats.total_die}
            </div>
            <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>DIE</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>📋 Últimos Scans</h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="results-table">
            <thead>
              <tr>
                <th>Data/Hora</th>
                <th style={{ textAlign: 'center' }}>Cartões</th>
                <th style={{ textAlign: 'center', color: '#10b981' }}>LIVE</th>
                <th style={{ textAlign: 'center', color: '#ef4444' }}>DIE</th>
              </tr>
            </thead>
            <tbody>
              {history.map(scan => (
                <tr key={scan.id}>
                  <td style={{ fontSize: '0.9rem' }}>
                    {new Date(scan.timestamp).toLocaleString('pt-BR')}
                  </td>
                  <td style={{ textAlign: 'center' }}>{scan.count}</td>
                  <td style={{ textAlign: 'center', color: '#10b981', fontWeight: 'bold' }}>
                    {scan.live}
                  </td>
                  <td style={{ textAlign: 'center', color: '#ef4444', fontWeight: 'bold' }}>
                    {scan.die}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <Link href="/" style={{
          flex: 1,
          padding: '0.75rem',
          background: '#3b82f6',
          color: 'white',
          borderRadius: '6px',
          textDecoration: 'none',
          textAlign: 'center',
          fontWeight: 'bold'
        }}>
          ← Dashboard
        </Link>
        <button onClick={exportHistory} style={{ flex: 1, background: '#10b981' }}>
          💾 Exportar
        </button>
        <button onClick={clearHistory} style={{ flex: 1, background: '#ef4444' }}>
          🗑️ Limpar
        </button>
      </div>
    </main>
  )
}
