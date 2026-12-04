'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function CookiesPage() {
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const [cookieCount, setCookieCount] = useState(0)
  const [manualCookies, setManualCookies] = useState('')
  const [isCapturing, setIsCapturing] = useState(false)

  useEffect(() => {
    checkCookiesStatus()

    // Listen para mensagens do popup
    const handleMessage = (event) => {
      if (event.origin !== window.location.origin) return

      if (event.data.type === 'COOKIES_CAPTURED') {
        const cookies = event.data.cookies
        saveCookies(cookies)
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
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

  const saveCookies = async (cookies) => {
    try {
      setIsCapturing(true)
      setMessage('Salvando cookies...')

      const response = await fetch('/api/capture-cookies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookies }),
      })

      if (response.ok) {
        const data = await response.json()
        setCookieCount(data.count)
        setStatus('success')
        setMessage(`✓ ${data.count} cookies capturados automaticamente!`)
        setManualCookies('')
        setTimeout(checkCookiesStatus, 1000)
      } else {
        throw new Error('Falha ao salvar cookies')
      }
    } catch (err) {
      setStatus('error')
      setMessage(`❌ ${err.message}`)
    } finally {
      setIsCapturing(false)
    }
  }

  const handleAutoCapture = () => {
    setIsCapturing(true)
    setStatus('loading')
    setMessage('Abrindo suryadental... Faça login e aguarde a captura automática')

    // Abre popup com página de captura
    const popupWidth = 800
    const popupHeight = 600
    const left = window.screenX + (window.outerWidth - popupWidth) / 2
    const top = window.screenY + (window.outerHeight - popupHeight) / 2

    window.open(
      '/cookies/capture',
      'suryadental_capture',
      `width=${popupWidth},height=${popupHeight},left=${left},top=${top}`
    )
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

      await saveCookies(cookies)
    } catch (err) {
      setStatus('error')
      setMessage(`❌ ${err.message}`)
    }
  }

  return (
    <main>
      <div className="header">
        <h2>⚙️ Gerenciar Cookies</h2>
        <p>Configure os cookies do suryadental automaticamente</p>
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
                Clique no botão abaixo para capturar automaticamente
              </div>
            </>
          )}
          {status === 'loading' && (
            <>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
              <div style={{ color: '#3b82f6', fontSize: '1.2rem', fontWeight: 'bold' }}>
                Aguardando Login...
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

        {/* Botão Automático Principal */}
        <button
          onClick={handleAutoCapture}
          disabled={isCapturing}
          style={{
            width: '100%',
            padding: '1.2rem',
            fontSize: '1.1rem',
            background: status === 'success' ? '#10b981' : '#3b82f6',
            marginBottom: '2rem',
            fontWeight: 'bold',
          }}
        >
          {isCapturing ? (
            <>
              <span className="spinner"></span>Capturando...
            </>
          ) : status === 'success' ? (
            '🔄 Atualizar Cookies'
          ) : (
            '🤖 Capturar Cookies Automaticamente'
          )}
        </button>

        {/* Divisor */}
        <div style={{
          textAlign: 'center',
          marginBottom: '2rem',
          color: '#64748b',
          fontSize: '0.9rem'
        }}>
          ━━━━━ OU ━━━━━
        </div>

        {/* Modo Manual */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ color: '#f1f5f9', marginBottom: '1rem', fontSize: '1rem' }}>
            📋 Modo Manual (Se o automático não funcionar)
          </h3>

          <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbd5e1', fontSize: '0.9rem' }}>
            Cole o JSON dos cookies:
          </label>
          <textarea
            value={manualCookies}
            onChange={(e) => setManualCookies(e.target.value)}
            placeholder={'{\n  "PHPSESSID": "abc123...",\n  "dataservices_customer_id": "xyz..."\n}'}
            style={{
              fontFamily: 'monospace',
              fontSize: '0.9rem',
              minHeight: '120px',
              marginBottom: '1rem'
            }}
          />

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={handleSaveManualCookies}
              style={{ flex: 1 }}
              disabled={!manualCookies.trim()}
            >
              ✓ Salvar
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
        </div>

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

      {/* Info */}
      <div className="card" style={{ maxWidth: '700px', margin: '2rem auto 0' }}>
        <h3 style={{ marginBottom: '1rem' }}>❓ Como Funciona?</h3>
        <p style={{ color: '#cbd5e1', marginBottom: '1rem' }}>
          O modo <strong>automático</strong> abre uma janela do suryadental.com.br. Após fazer login, os cookies são capturados automaticamente e salvos. Nenhum comando, cópia ou cola necessário!
        </p>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
          💡 Se o automático não funcionar (bloqueado pelo navegador), use o modo manual como fallback.
        </p>
      </div>
    </main>
  )
}
