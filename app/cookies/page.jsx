'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function CookiesPage() {
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const [cookieCount, setCookieCount] = useState(0)
  const [manualCookies, setManualCookies] = useState('')
  const [isCapturing, setIsCapturing] = useState(false)
  const [debug, setDebug] = useState('')
  const [proxyInput, setProxyInput] = useState('')
  const [proxyConfigured, setProxyConfigured] = useState(false)

  useEffect(() => {
    checkCookiesStatus()
    checkProxyStatus()

    const handleMessage = (event) => {
      if (event.origin !== window.location.origin) return
      if (event.data.type === 'COOKIES_CAPTURED') {
        const cookies = event.data.cookies
        console.log('📨 Recebeu do popup:', Object.keys(cookies).length, 'cookies')
        saveCookies(cookies)
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  const checkCookiesStatus = () => {
    try {
      const cookies = JSON.parse(localStorage.getItem('suryadental_cookies') || 'null')
      const count = cookies ? Object.keys(cookies).length : 0

      if (count > 0) {
        setCookieCount(count)
        setStatus('success')
        setMessage(`✓ ${count} cookies configurados`)
        setDebug(`Cookies: PHPSESSID=${cookies.PHPSESSID ? '✓' : '✗'}, dataservices_customer_id=${cookies.dataservices_customer_id ? '✓' : '✗'}`)
      } else {
        setStatus('idle')
        setDebug('Nenhum cookie configurado')
      }
    } catch (err) {
      setStatus('idle')
      setDebug(`Erro: ${err.message}`)
    }
  }

  const checkProxyStatus = () => {
    try {
      const proxy = localStorage.getItem('suryadental_proxy')
      if (proxy) {
        setProxyConfigured(true)
        setProxyInput(proxy)
      }
    } catch (err) {
      console.error('Erro ao verificar proxy:', err)
    }
  }

  const parseProxy = (input) => {
    // Formato: host:porta:username:password
    const parts = input.trim().split(':')
    if (parts.length !== 4) {
      throw new Error('Formato inválido. Use: host:porta:username:password')
    }
    const [host, port, username, password] = parts
    if (!host || !port || !username || !password) {
      throw new Error('Todos os campos (host, porta, username, password) são obrigatórios')
    }
    if (isNaN(parseInt(port))) {
      throw new Error('Porta deve ser um número')
    }
    return { host, port, username, password }
  }

  const handleSaveProxy = () => {
    try {
      if (!proxyInput.trim()) {
        setProxyConfigured(false)
        localStorage.removeItem('suryadental_proxy')
        setStatus('idle')
        setMessage('Proxy removido')
        return
      }

      const proxy = parseProxy(proxyInput)
      localStorage.setItem('suryadental_proxy', proxyInput)
      setProxyConfigured(true)
      setStatus('success')
      setMessage(`✓ Proxy configurado: ${proxy.host}:${proxy.port}`)
      setDebug(`Host: ${proxy.host}, Porta: ${proxy.port}, User: ${proxy.username}`)
    } catch (err) {
      setStatus('error')
      setMessage(`❌ ${err.message}`)
      setProxyConfigured(false)
    }
  }

  const handleRemoveProxy = () => {
    localStorage.removeItem('suryadental_proxy')
    setProxyInput('')
    setProxyConfigured(false)
    setStatus('idle')
    setMessage('Proxy removido')
  }

  const parseCookies = (input) => {
    console.log('🔄 Analisando formato de cookies...')

    // 1. Já é JSON?
    try {
      const json = JSON.parse(input)
      if (typeof json === 'object' && json !== null && Object.keys(json).length > 0) {
        console.log('✓ Detectado: JSON')
        return json
      }
    } catch (e) {
      // Não é JSON
    }

    // 2. Formato de tabela do DevTools (Application > Cookies) ou lista simples
    const cookies = {}
    const lines = input.split('\n')
    const META_KEYS = new Set(['domain', 'expires', 'httponly', 'path', 'samesite', 'secure', 'value'])
    const stripQuotes = (v) => v.trim().replace(/^(["'])(.*)\1$/, '$2')

    let pendingName = null

    for (const rawLine of lines) {
      const trimmed = rawLine.trim()
      if (!trimmed) continue

      let key = null
      let value = ''

      const tabMatch = trimmed.match(/^([^\t]+)\t+(.*)$/)
      const spaceMatch = !tabMatch && trimmed.match(/^(\S+)\s{2,}(.+)$/)
      const equalMatch = !tabMatch && !spaceMatch && trimmed.match(/^([^=]+)=(.+)$/)

      if (tabMatch) {
        key = tabMatch[1].trim()
        value = tabMatch[2].trim()
      } else if (spaceMatch) {
        key = spaceMatch[1].trim()
        value = spaceMatch[2].trim()
      } else if (equalMatch) {
        key = equalMatch[1].trim()
        value = decodeURIComponent(equalMatch[2].trim())
      } else {
        // Linha só com o nome (sem valor): provavelmente o início de um bloco
        // "NomeDoCookie" seguido de domain/expires/.../value nas linhas seguintes
        key = trimmed
        value = ''
      }

      const keyLower = key.toLowerCase()

      if (META_KEYS.has(keyLower)) {
        if (keyLower === 'value' && pendingName) {
          cookies[pendingName] = stripQuotes(value)
          pendingName = null
        }
        // domain/expires/httpOnly/path/samesite/secure: ignorados
        continue
      }

      if (!value) {
        // Nome de cookie sem valor na mesma linha: espera um bloco de metadata
        // (domain, expires, ..., value) nas próximas linhas
        pendingName = key
        continue
      }

      cookies[key] = stripQuotes(value)
      pendingName = null
    }

    if (Object.keys(cookies).length > 0) {
      console.log('✓ Detectado: Lista -', Object.keys(cookies).length, 'cookies')
      return cookies
    }

    console.log('❌ Nenhum formato reconhecido')
    return null
  }

  const saveCookies = (cookies) => {
    try {
      setIsCapturing(false)
      localStorage.setItem('suryadental_cookies', JSON.stringify(cookies))

      const count = Object.keys(cookies).length
      setCookieCount(count)
      setStatus('success')
      setMessage(`✓ ${count} cookies salvos neste navegador`)
      setManualCookies('')
      setDebug(`Salvou: ${Object.keys(cookies).slice(0, 5).join(', ')}...`)
    } catch (err) {
      setStatus('error')
      setMessage(`❌ ${err.message}`)
      setDebug(`Erro: ${err.message}`)
    }
  }

  const handleAutoCapture = () => {
    console.log('📱 Abrindo popup de captura...')
    setIsCapturing(true)
    setStatus('loading')
    setMessage('Abrindo suryadental... Faça login e clique no botão para capturar')

    const popupWidth = 1000
    const popupHeight = 700
    const left = window.screenX + (window.outerWidth - popupWidth) / 2
    const top = window.screenY + (window.outerHeight - popupHeight) / 2

    const popup = window.open(
      '/cookies/capture',
      'suryadental_capture',
      `width=${popupWidth},height=${popupHeight},left=${left},top=${top}`
    )

    if (!popup) {
      setStatus('error')
      setMessage('❌ Popup bloqueado pelo navegador')
    }
  }

  const handleSaveManualCookies = async () => {
    try {
      console.log('📝 Salvando cookies manuais...')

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

      console.log('✓ Parsed:', Object.keys(cookies).length, 'cookies')
      await saveCookies(cookies)
    } catch (err) {
      console.error('❌ Erro:', err)
      setStatus('error')
      setMessage(`❌ ${err.message}`)
      setDebug(`Erro ao processar: ${err.message}`)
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

          {debug && (
            <div style={{
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid #475569',
              fontSize: '0.75rem',
              color: '#64748b',
              fontFamily: 'monospace'
            }}>
              {debug}
            </div>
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

        {/* Proxy Configuration */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ color: '#f1f5f9', marginBottom: '1rem', fontSize: '1rem' }}>
            🌐 Proxy Residencial (Opcional)
          </h3>

          <label style={{ display: 'block', marginBottom: '0.5rem', color: '#cbd5e1', fontSize: '0.9rem' }}>
            Cole o proxy neste formato:
          </label>
          <code style={{
            display: 'block',
            padding: '0.75rem',
            background: '#1e293b',
            borderRadius: '4px',
            marginBottom: '1rem',
            fontSize: '0.85rem',
            color: '#94a3b8'
          }}>
            host:porta:username:password
          </code>

          <textarea
            value={proxyInput}
            onChange={(e) => setProxyInput(e.target.value)}
            placeholder="sv1.example.com:10000:user123:pass456"
            style={{
              fontFamily: 'monospace',
              fontSize: '0.85rem',
              minHeight: '60px',
              marginBottom: '1rem'
            }}
          />

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={handleSaveProxy}
              style={{ flex: 1 }}
            >
              {proxyConfigured ? '🔄 Atualizar Proxy' : '✓ Salvar Proxy'}
            </button>
            {proxyConfigured && (
              <button
                onClick={handleRemoveProxy}
                style={{
                  flex: 1,
                  background: '#ef4444',
                  cursor: 'pointer'
                }}
              >
                ✕ Remover Proxy
              </button>
            )}
          </div>

          {proxyConfigured && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem',
              background: '#064e3b',
              borderRadius: '4px',
              color: '#10b981',
              fontSize: '0.9rem'
            }}>
              ✓ Proxy ativo: {proxyInput.split(':')[0]}:{proxyInput.split(':')[1]}
            </div>
          )}
        </div>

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
            Cole os cookies aqui:
          </label>
          <textarea
            value={manualCookies}
            onChange={(e) => setManualCookies(e.target.value)}
            placeholder={'Cole aqui:\n• JSON\n• Lista (como no DevTools)\n• Cookie string'}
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
