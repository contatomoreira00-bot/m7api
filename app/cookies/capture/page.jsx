'use client'

import { useEffect, useState } from 'react'

export default function CapturePage() {
  const [isCaptured, setIsCaptured] = useState(false)
  const [message, setMessage] = useState('')

  const handleCapture = () => {
    try {
      // Extrai cookies da página atual
      const cookies = document.cookie
        .split(';')
        .reduce((acc, cookie) => {
          const [name, value] = cookie.trim().split('=')
          if (name && value) {
            acc[name] = decodeURIComponent(value)
          }
          return acc
        }, {})

      if (Object.keys(cookies).length === 0) {
        setMessage('❌ Nenhum cookie encontrado. Faça login primeiro!')
        return
      }

      // Envia para parent window
      window.opener.postMessage(
        {
          type: 'COOKIES_CAPTURED',
          cookies: cookies,
        },
        window.location.origin
      )

      setIsCaptured(true)
      setMessage(`✓ ${Object.keys(cookies).length} cookies capturados!`)
      setTimeout(() => window.close(), 2000)
    } catch (err) {
      setMessage(`❌ Erro: ${err.message}`)
    }
  }

  return (
    <main style={{
      maxWidth: '600px',
      margin: '0 auto',
      padding: '2rem',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
      background: '#0f172a',
      color: '#e2e8f0',
      fontFamily: 'system-ui'
    }}>
      <div style={{
        position: 'fixed',
        bottom: '2rem',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 4rem)',
        maxWidth: '500px',
        padding: '1.5rem',
        background: '#1e293b',
        border: '1px solid #475569',
        borderRadius: '8px',
        boxShadow: '0 20px 25px rgba(0, 0, 0, 0.5)',
        zIndex: 9999
      }}>
        {!isCaptured ? (
          <>
            <h2 style={{ color: '#f1f5f9', marginBottom: '0.5rem', fontSize: '1.1rem' }}>
              🔐 Captura de Cookies
            </h2>
            <p style={{ color: '#94a3b8', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              Faça login no suryadental acima. Quando terminar, clique no botão abaixo para capturar seus cookies automaticamente.
            </p>

            <button
              onClick={handleCapture}
              style={{
                width: '100%',
                padding: '0.75rem',
                fontSize: '1rem',
                background: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
              onMouseOver={(e) => e.target.style.background = '#059669'}
              onMouseOut={(e) => e.target.style.background = '#10b981'}
            >
              ✓ Fiz Login - Capturar Cookies
            </button>

            {message && (
              <div style={{
                marginTop: '1rem',
                padding: '0.75rem',
                background: '#7f1d1d',
                color: '#fca5a5',
                borderRadius: '4px',
                fontSize: '0.85rem',
                textAlign: 'center'
              }}>
                {message}
              </div>
            )}
          </>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✓</div>
            <h2 style={{ color: '#10b981', marginBottom: '0.5rem' }}>
              Sucesso!
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              {message}
            </p>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '1rem' }}>
              Esta janela fechará automaticamente...
            </p>
          </div>
        )}

        <style>{`
          body {
            margin: 0;
            padding: 0;
          }
        `}</style>
      </div>

      {/* Iframe com suryadental ocupando a tela */}
      <iframe
        src="https://www.suryadental.com.br"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          border: 'none',
          zIndex: 1,
        }}
      />
    </main>
  )
}
