'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
    const interval = setInterval(fetchStats, 5000) // Atualiza a cada 5s
    return () => clearInterval(interval)
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/scan-history')
      const data = await response.json()
      setStats(data)
      setLoading(false)
    } catch (err) {
      console.error('Erro ao carregar stats:', err)
    }
  }

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Carregando...</div>
  }

  const livePercent = stats.total_cards > 0 ? Math.round((stats.total_live / stats.total_cards) * 100) : 0
  const diePercent = stats.total_cards > 0 ? Math.round((stats.total_die / stats.total_cards) * 100) : 0

  return (
    <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
      <div className="header" style={{ marginBottom: '3rem' }}>
        <h1>📊 Dashboard de Scans</h1>
        <p>Histórico e estatísticas de validação</p>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div style={{
          background: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '8px',
          padding: '1.5rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2.5rem', color: '#3b82f6', fontWeight: 'bold' }}>
            {stats.total_scans}
          </div>
          <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Total de Scans
          </div>
        </div>

        <div style={{
          background: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '8px',
          padding: '1.5rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2.5rem', color: '#10b981', fontWeight: 'bold' }}>
            {stats.total_live}
          </div>
          <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Cartões LIVE ({livePercent}%)
          </div>
        </div>

        <div style={{
          background: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '8px',
          padding: '1.5rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2.5rem', color: '#ef4444', fontWeight: 'bold' }}>
            {stats.total_die}
          </div>
          <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Cartões DIE ({diePercent}%)
          </div>
        </div>

        <div style={{
          background: '#1e293b',
          border: '1px solid #475569',
          borderRadius: '8px',
          padding: '1.5rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2.5rem', color: '#f59e0b', fontWeight: 'bold' }}>
            {stats.total_error}
          </div>
          <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Erros
          </div>
        </div>
      </div>

      {/* Scans History */}
      <div style={{
        background: '#1e293b',
        border: '1px solid #475569',
        borderRadius: '8px',
        padding: '1.5rem',
        marginBottom: '2rem'
      }}>
        <h2 style={{ marginBottom: '1rem', color: '#f1f5f9' }}>
          📋 Últimos Scans
        </h2>

        {stats.scans && stats.scans.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse'
            }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #475569' }}>
                  <th style={{ textAlign: 'left', padding: '0.75rem', color: '#cbd5e1' }}>Data</th>
                  <th style={{ textAlign: 'center', padding: '0.75rem', color: '#cbd5e1' }}>Cartões</th>
                  <th style={{ textAlign: 'center', padding: '0.75rem', color: '#10b981' }}>LIVE</th>
                  <th style={{ textAlign: 'center', padding: '0.75rem', color: '#ef4444' }}>DIE</th>
                  <th style={{ textAlign: 'center', padding: '0.75rem', color: '#f59e0b' }}>Erro</th>
                </tr>
              </thead>
              <tbody>
                {stats.scans.map(scan => (
                  <tr key={scan.id} style={{ borderBottom: '1px solid #334155' }}>
                    <td style={{ padding: '0.75rem', color: '#cbd5e1', fontSize: '0.9rem' }}>
                      {new Date(scan.timestamp).toLocaleString('pt-BR')}
                    </td>
                    <td style={{ textAlign: 'center', padding: '0.75rem', color: '#cbd5e1' }}>
                      {scan.count}
                    </td>
                    <td style={{ textAlign: 'center', padding: '0.75rem', color: '#10b981', fontWeight: 'bold' }}>
                      {scan.live}
                    </td>
                    <td style={{ textAlign: 'center', padding: '0.75rem', color: '#ef4444', fontWeight: 'bold' }}>
                      {scan.die}
                    </td>
                    <td style={{ textAlign: 'center', padding: '0.75rem', color: '#f59e0b', fontWeight: 'bold' }}>
                      {scan.error}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>
            Nenhum scan realizado ainda
          </div>
        )}
      </div>

      {/* Links */}
      <div style={{ display: 'flex', gap: '1rem' }}>
        <Link href="/" style={{
          padding: '0.75rem 1.5rem',
          background: '#3b82f6',
          color: 'white',
          borderRadius: '6px',
          textDecoration: 'none',
          fontWeight: 'bold'
        }}>
          ← Dashboard de Validação
        </Link>
      </div>
    </main>
  )
}
