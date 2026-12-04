'use client'

import { useEffect, useState } from 'react'

export default function CapturePage() {
  const [status, setStatus] = useState('loading')
  const [iframeLoaded, setIframeLoaded] = useState(false)

  useEffect(() => {
    // Aguarda um pouco para a página carregar
    setTimeout(() => {
      setStatus('waiting')
    }, 2000)

    // Interval para verificar cookies
    const checkInterval = setInterval(() => {
      try {
        // Tenta ler cookies (mesmo que seja restringido)
        const cookieString = document.cookie

        if (cookieString && cookieString.length > 0) {
          // Encontrou cookies, extrai e envia
          const cookies = cookieString
            .split(';')
            .reduce((acc, cookie) => {
              const [name, value] = cookie.trim().split('=')
              if (name && value) {
                acc[name] = decodeURIComponent(value)
              }
              return acc
            }, {})

          if (Object.keys(cookies).length > 0) {
            // Envia para parent window
            window.opener.postMessage(
              {
                type: 'COOKIES_CAPTURED',
                cookies: cookies,
              },
              window.location.origin
            )

            setStatus('captured')
            setTimeout(() => window.close(), 2000)
          }
        }
      } catch (err) {
        console.log('Aguardando login...')
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [])

  return (
    <main style={{
      maxWidth: '600px',
      margin: '2rem auto',
      padding: '2rem',
      textAlign: 'center'
    }}>
      <div style={{
        padding: '2rem',
        background: '#1e293b',
        borderRadius: '8px',
        textAlign: 'center'
      }}>
        {status === 'loading' && (
          <>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
            <h2 style={{ color: '#f1f5f9', marginBottom: '0.5rem' }}>
              Carregando suryadental...
            </h2>
            <p style={{ color: '#94a3b8' }}>
              A página está abrindo. Faça login quando aparecer.
            </p>
          </>
        )}

        {status === 'waiting' && (
          <>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>👁️</div>
            <h2 style={{ color: '#f1f5f9', marginBottom: '0.5rem' }}>
              Aguardando Login...
            </h2>
            <p style={{ color: '#94a3b8' }}>
              Faça login no suryadental acima. Os cookies serão capturados automaticamente.
            </p>
          </>
        )}

        {status === 'captured' && (
          <>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>✓</div>
            <h2 style={{ color: '#10b981', marginBottom: '0.5rem' }}>
              Cookies Capturados!
            </h2>
            <p style={{ color: '#94a3b8' }}>
              Esta janela fechará automaticamente. Volte ao dashboard para começar a validar.
            </p>
          </>
        )}
      </div>

      {/* Iframe oculto com suryadental */}
      <iframe
        src="https://www.suryadental.com.br"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          border: 'none',
          zIndex: -1,
        }}
        onLoad={() => setIframeLoaded(true)}
      />

      <style>{`
        body {
          margin: 0;
          padding: 0;
          background: #0f172a;
          color: #e2e8f0;
          font-family: system-ui;
        }
      `}</style>
    </main>
  )
}
