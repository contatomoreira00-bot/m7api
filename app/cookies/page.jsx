'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

export default function CookiesPage() {
  const iframeRef = useRef(null)
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const [cookieCount, setCookieCount] = useState(0)
  const [showIframe, setShowIframe] = useState(false)
  const [mode, setMode] = useState('auto') // auto ou manual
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

  const handleCaptureCookies = () => {
    setShowIframe(true)
    setStatus('loading')
    setMessage('Abrindo suryadental.com.br...')
  }

  const handleSaveCookiesFromIframe = async () => {
    try {
      setMessage('Capturando cookies do iframe...')

      // Tenta acessar cookies do iframe
      const iframe = iframeRef.current
      if (!iframe || !iframe.contentWindow || !iframe.contentWindow.document) {
        throw new Error(
          'Cookies podem estar bloqueados por CORS. Use o modo manual para colar os cookies.'
        )
      }

      // Extrai cookies do iframe
      const cookies = iframe.contentWindow.document.cookie
        .split(';')
        .reduce((acc, cookie) => {
          const [name, value] = cookie.trim().split('=')
          if (name && value) {
            acc[name] = decodeURIComponent(value)
          }
          return acc
        }, {})

      if (Object.keys(cookies).length === 0) {
        throw new Error('Nenhum cookie encontrado. Faça login primeiro.')
      }

      // Envia para o servidor
      const response = await fetch('/api/capture-cookies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookies }),
      })

      if (response.ok) {
        const data = await response.json()
        setCookieCount(data.count)
        setStatus('success')
        setMessage(`✓ ${data.count} cookies capturados e salvos com sucesso!`)
        setShowIframe(false)
      } else {
        throw new Error('Falha ao capturar cookies')
      }
    } catch (err) {
      setStatus('error')
      setMessage(`❌ ${err.message}`)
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
        setMode('auto')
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
        <p>Configure os cookies do suryadental para validação funcionar</p>
      </div>

      <div className="card" style={{ maxWidth: '700px', margin: '0 auto' }}>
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
                Clique abaixo para fazer login e capturar
              </div>
            </>
          )}
          {status === 'loading' && (
            <>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
              <div style={{ color: '#3b82f6', fontSize: '1.2rem', fontWeight: 'bold' }}>
                Preparando...
              </div>
              <div style={{ color: '#94a3b8', marginTop: '0.5rem' }}>
                {message}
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

        {/* Seletor de Modo */}
        <div className="form-group" style={{ marginBottom: '2rem' }}>
          <label>Escolha o modo de captura:</label>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <button
              onClick={() => setMode('auto')}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: mode === 'auto' ? '#3b82f6' : '#1e293b',
                border: `2px solid ${mode === 'auto' ? '#3b82f6' : '#475569'}`,
                color: '#e2e8f0',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              📱 Automático (Iframe)
            </button>
            <button
              onClick={() => setMode('manual')}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: mode === 'manual' ? '#3b82f6' : '#1e293b',
                border: `2px solid ${mode === 'manual' ? '#3b82f6' : '#475569'}`,
                color: '#e2e8f0',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              📋 Manual (Colar JSON)
            </button>
          </div>
        </div>

        {/* Modo Automático */}
        {mode === 'auto' && (
          <>
            {showIframe ? (
              <>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbd5e1' }}>
                  📱 Faça login no suryadental.com.br abaixo:
                </label>
                <iframe
                  ref={iframeRef}
                  src="https://www.suryadental.com.br"
                  style={{
                    width: '100%',
                    height: '500px',
                    border: '1px solid #475569',
                    borderRadius: '6px',
                    marginBottom: '1rem'
                  }}
                />
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button onClick={handleSaveCookiesFromIframe} style={{ flex: 1 }}>
                    ✓ Capturar Cookies
                  </button>
                  <button
                    onClick={() => setShowIframe(false)}
                    style={{
                      flex: 1,
                      background: '#64748b',
                      cursor: 'pointer'
                    }}
                  >
                    ✕ Cancelar
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={handleCaptureCookies}
                style={{
                  width: '100%',
                  padding: '1rem',
                  fontSize: '1rem',
                  background: status === 'success' ? '#10b981' : '#3b82f6',
                }}
              >
                {status === 'success' ? '🔄 Atualizar Cookies' : '📱 Capturar Cookies'}
              </button>
            )}
          </>
        )}

        {/* Modo Manual */}
        {mode === 'manual' && (
          <>
            <div className="form-group">
              <label>Cole o JSON dos cookies aqui:</label>
              <textarea
                value={manualCookies}
                onChange={(e) => setManualCookies(e.target.value)}
                placeholder={'{\n  "PHPSESSID": "...",\n  "dataservices_customer_id": "..."\n}'}
                style={{
                  fontFamily: 'monospace',
                  fontSize: '0.9rem',
                  minHeight: '150px',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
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
            <div style={{ marginTop: '1rem', padding: '1rem', background: '#1e293b', borderRadius: '6px' }}>
              <p style={{ color: '#cbd5e1', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                💡 <strong>Como obter o JSON?</strong>
              </p>
              <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                1. Abra o navegador<br/>
                2. Vá para suryadental.com.br<br/>
                3. Faça login normalmente<br/>
                4. Abra o console (F12)<br/>
                5. Cole: <code style={{ background: '#0f172a', padding: '2px 4px' }}>
                  JSON.parse(JSON.stringify(Object.fromEntries(document.cookie.split('; ').map(x =&gt; x.split('=')))))
                </code><br/>
                6. Copie o resultado e cole aqui
              </p>
            </div>
          </>
        )}

        <Link href="/" style={{
          display: 'inline-block',
          width: '100%',
          padding: '0.75rem',
          textAlign: 'center',
          border: '1px solid #475569',
          borderRadius: '6px',
          color: '#3b82f6',
          textDecoration: 'none',
          marginTop: '1rem'
        }}>
          ← Voltar ao Dashboard
        </Link>
      </div>
    </main>
  )
}
