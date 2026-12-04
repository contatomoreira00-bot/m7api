import './globals.css'

export const metadata = {
  title: 'ProjectZ M7 API - Card Validator',
  description: 'Dashboard para validação de cartões via Pagarme',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
