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

  const parseCookies = (input) => {
    // Tenta múltiplos formatos

    // 1. Já é JSON?
    try {
      const json = JSON.parse(input)
      if (typeof json === 'object' && json !== null) {
        return json
      }
    } catch (e) {
      // Não é JSON, tenta outros formatos
    }

    // 2. Formato de lista (name\tvalue ou name: value)
    const cookies = {}
    const lines = input.split('\n').filter(line => line.trim())

    for (const line of lines) {
      // Tira espaços extras
      const trimmed = line.trim()

      // Pula linhas vazias ou que começam com "domain", "path", etc
      if (!trimmed || trimmed.startsWith('domain') || trimmed.startsWith('expires') ||
          trimmed.startsWith('httpOnly') || trimmed.startsWith('path') ||
          trimmed.startsWith('samesite') || trimmed.startsWith('secure') ||
          trimmed.startsWith('value') || trimmed.startsWith('expires')) {
        continue
      }

      // Detecta formato: "name\tvalue" ou "name  value" (tabs ou múltiplos espaços)
      const tabMatch = trimmed.match(/^([^\t]+)\t(.+)$/)
      if (tabMatch) {
        const [, name, value] = tabMatch
        cookies[name.trim()] = value.trim().replace(/^"(.*)"$/, '$1')
        continue
      }

      // Detecta formato com múltiplos espaços
      const spaceMatch = trimmed.match(/^([^\s]+)\s{2,}(.+)$/)
      if (spaceMatch) {
        const [, name, value] = spaceMatch
        cookies[name.trim()] = value.trim().replace(/^"(.*)"$/, '$1')
        continue
      }

      // Detecta formato: name=value (cookie string)
      const equalMatch = trimmed.match(/^([^=]+)=(.+)$/)
      if (equalMatch && !trimmed.includes('domain') && !trimmed.includes('path')) {
        const [, name, value] = equalMatch
        cookies[name.trim()] = decodeURIComponent(value.trim())
      }
    }

    return Object.keys(cookies).length > 0 ? cookies : null
  }

  const saveCookies = async (cookies) => {
    try {
      setIsCapturing(false)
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
        setMessage(`✓ ${data.count} cookies capturados com sucesso!`)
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

  const handleAutoCapture = () => {
    setIsCapturing(true)
    setStatus('loading')
    setMessage('Abrindo suryadental... Faça login e clique no botão para capturar')

    const popupWidth = 1000
    const popupHeight = 700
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
      if (!manualCookies.trim()) {
        setStatus('error')
        setMessage('❌ Cole os cookies para continuar')
        return
      }

      setMessage('Analisando cookies...')

      const cookies = parseCookies(manualCookies)

      if (!cookies || Object.keys(cookies).length === 0) {
        throw new Error(
          'Formato não reconhecido. Cole no formato:\n' +
          '• JSON: {"name":"value",...}\n' +
          '• Lista: (como aparece no DevTools)'
        )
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
                Use uma das opções abaixo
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
              <div style={{ color: '#94a3b8', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                {message}
              </div>
            </>
          )}
        </div>

        {/* Botão Automático */}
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
              <span className="spinner"></span>Abrindo suryadental...
            </>
          ) : status === 'success' ? (
            '🔄 Atualizar Cookies'
          ) : (
            '📱 Abrir Suryadental & Capturar'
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
            📋 Colar Cookies (qualquer formato)
          </h3>

          <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbd5e1', fontSize: '0.9rem' }}>
            Cole os cookies aqui (aceita múltiplos formatos):
          </label>
          <textarea
            value={manualCookies}
            onChange={(e) => setManualCookies(e.target.value)}
            placeholder={'Cole aqui:\n• JSON: {"PHPSESSID":"...", ...}\n• Lista: (como no DevTools)\n• Cookie string: name=value;name=value'}
            style={{
              fontFamily: 'monospace',
              fontSize: '0.85rem',
              minHeight: '120px',
              marginBottom: '1rem'
            }}
          />

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={handleSaveManualCookies}
              style={{ flex: 1 }}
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
    </main>
  )
}
