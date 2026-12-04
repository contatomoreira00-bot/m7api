'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function CookiesPage() {
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const [cookieCount, setCookieCount] = useState(0)
  const [manualCookies, setManualCookies] = useState('')

  useEffect(() => {
    checkCookiesStatus()
  }, [])

  const checkCookiesStatus = async () => {
    try {
      const response = await fetch('/api/check-cookies')
      const data = await response.json()
      if (data.configured && data.count) {
        setCookieCount(data.count)
        setStatus('success')
        setMessage(`✓ ${data.count} cookies configurados`)
      } else {
        setStatus('idle')
      }
    } catch (err) {
      setStatus('idle')
    }
  }

  const handleSaveManualCookies = async () => {
    try {
      setMessage('Validando e salvando cookies...')

      let cookies
      try {
        cookies = JSON.parse(manualCookies)
      } catch {
        throw new Error('JSON inválido. Copie exatamente como apresentado.')
      }

      if (!cookies || typeof cookies !== 'object' || Object.keys(cookies).length === 0) {
        throw new Error('Cookies vazios ou formato inválido')
      }

      const response = await fetch('/api/capture-cookies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookies }),
      })

      if (response.ok) {
        const data = await response.json()
        setCookieCount(data.count)
        setStatus('success')
        setMessage(`✓ ${data.count} cookies salvos com sucesso!`)
        setManualCookies('')
        setTimeout(checkCookiesStatus, 1000)
      } else {
        throw new Error('Falha ao salvar cookies')
      }
    } catch (err) {
      setStatus('error')
      setMessage(`❌ ${err.message}`)
    }
  }

  return (
    <main>
      <div className="header">
        <h2>⚙️ Gerenciar Cookies</h2>
        <p>Configure os cookies do suryadental para a validação funcionar</p>
      </div>

      <div className="card" style={{ maxWidth: '700px', margin: '0 auto' }}>
        {/* Status */}
        <div style={{
          padding: '1.5rem',
          background: '#0f172a',
          borderRadius: '6px',
          marginBottom: '2rem',
          textAlign: 'center'
        }}>
          {status === 'success' && (
            <>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>✓</div>
              <div style={{ color: '#10b981', fontSize: '1.2rem', fontWeight: 'bold' }}>
                Cookies Configurados
              </div>
              <div style={{ color: '#94a3b8', marginTop: '0.5rem' }}>
                {cookieCount} cookies ativos
              </div>
            </>
          )}
          {status === 'idle' && (
            <>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⚠️</div>
              <div style={{ color: '#f59e0b', fontSize: '1.2rem', fontWeight: 'bold' }}>
                Cookies Não Configurados
              </div>
              <div style={{ color: '#94a3b8', marginTop: '0.5rem' }}>
                Cole os cookies abaixo para começar
              </div>
            </>
          )}
          {status === 'error' && (
            <>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>❌</div>
              <div style={{ color: '#ef4444', fontSize: '1.2rem', fontWeight: 'bold' }}>
                Erro
              </div>
              <div style={{ color: '#94a3b8', marginTop: '0.5rem' }}>
                {message}
              </div>
            </>
          )}
        </div>

        {/* Instruções */}
        <div style={{
          padding: '1rem',
          background: '#1e293b',
          borderRadius: '6px',
          marginBottom: '2rem',
          borderLeft: '4px solid #3b82f6'
        }}>
          <h3 style={{ color: '#f1f5f9', marginBottom: '0.5rem', fontSize: '1rem' }}>
            📋 Como Obter os Cookies?
          </h3>
          <ol style={{ color: '#cbd5e1', fontSize: '0.9rem', lineHeight: '1.8', paddingLeft: '1.5rem' }}>
            <li>
              <a
                href="https://www.suryadental.com.br"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#3b82f6', textDecoration: 'underline' }}
              >
                Abra suryadental.com.br em uma nova aba
              </a>
            </li>
            <li>Faça login normalmente</li>
            <li>Abra o <strong>Console</strong> (F12 ou Ctrl+Shift+K)</li>
            <li>
              Cole este comando:
              <div style={{
                background: '#0f172a',
                padding: '0.5rem',
                borderRadius: '4px',
                marginTop: '0.25rem',
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                overflow: 'auto',
                color: '#10b981'
              }}>
                JSON.stringify(Object.fromEntries(document.cookie.split('; ').map(x =&gt; x.split('='))))
              </div>
            </li>
            <li>Pressione ENTER e copie o resultado (JSON)</li>
            <li>Cole no campo abaixo</li>
          </ol>
        </div>

        {/* Input de Cookies */}
        <div className="form-group">
          <label>Cole o JSON dos cookies aqui:</label>
          <textarea
            value={manualCookies}
            onChange={(e) => setManualCookies(e.target.value)}
            placeholder={'{\n  "PHPSESSID": "abc123...",\n  "dataservices_customer_id": "xyz..."\n}'}
            style={{
              fontFamily: 'monospace',
              fontSize: '0.9rem',
              minHeight: '150px',
            }}
          />
        </div>

        {/* Botões */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <button
            onClick={handleSaveManualCookies}
            style={{ flex: 1 }}
            disabled={!manualCookies.trim()}
          >
            ✓ Salvar Cookies
          </button>
          <button
            onClick={() => setManualCookies('')}
            style={{
              flex: 1,
              background: '#64748b',
              cursor: 'pointer'
            }}
          >
            ✕ Limpar
          </button>
        </div>

        {status === 'success' && (
          <button
            onClick={() => setManualCookies('')}
            style={{
              width: '100%',
              background: '#10b981',
              marginBottom: '1rem'
            }}
          >
            🔄 Atualizar com Novos Cookies
          </button>
        )}

        {/* Link Voltar */}
        <Link href="/" style={{
          display: 'inline-block',
          width: '100%',
          padding: '0.75rem',
          textAlign: 'center',
          border: '1px solid #475569',
          borderRadius: '6px',
          color: '#3b82f6',
          textDecoration: 'none',
        }}>
          ← Voltar ao Dashboard
        </Link>
      </div>

      {/* FAQ */}
      <div className="card" style={{ maxWidth: '700px', margin: '2rem auto 0' }}>
        <h3 style={{ marginBottom: '1rem' }}>❓ Dúvidas Frequentes</h3>

        <div style={{ marginBottom: '1.5rem' }}>
          <strong style={{ color: '#f1f5f9' }}>P: Meus cookies estão sendo salvos em algum lugar seguro?</strong>
          <p style={{ color: '#cbd5e1', marginTop: '0.5rem', fontSize: '0.9rem' }}>
            R: Sim! Os cookies são salvos apenas para esta sessão do navegador. Não são enviados para servidores externos.
          </p>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <strong style={{ color: '#f1f5f9' }}>P: Por quanto tempo os cookies são válidos?</strong>
          <p style={{ color: '#cbd5e1', marginTop: '0.5rem', fontSize: '0.9rem' }}>
            R: Geralmente 24 horas. Quando expirem, você precisará capturar novos cookies.
          </p>
        </div>

        <div>
          <strong style={{ color: '#f1f5f9' }}>P: E se receber erro de autenticação ao validar?</strong>
          <p style={{ color: '#cbd5e1', marginTop: '0.5rem', fontSize: '0.9rem' }}>
            R: Seus cookies expiraram. Volte aqui e obtenha novos cookies pelo mesmo processo.
          </p>
        </div>
      </div>
    </main>
  )
}
