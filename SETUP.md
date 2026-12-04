# Setup - ProjectZ M7 API

## ⚙️ Pré-requisitos

A API precisa de cookies de sessão do suryadental.com.br para funcionar. Siga os passos abaixo:

## 1️⃣ Capturar Cookies Localmente

No seu computador (onde você tem acesso ao suryadental):

```bash
# Instalar Playwright (primeira vez)
pip install playwright
playwright install chromium

# Capturar cookies
python scripts/capture_suryadental_cookies.py
```

O navegador abrirá. Faça login no suryadental.com.br normalmente e retorne ao terminal.

Você verá um JSON assim:
```json
{
  "PHPSESSID": "abc123...",
  "dataservices_customer_id": "xyz...",
  "other_cookie": "..."
}
```

## 2️⃣ Configurar na Vercel

1. Vá para o projeto na Vercel: https://vercel.com/dashboard
2. Projeto **projectz-m7api**
3. **Settings** → **Environment Variables**
4. Adicione:
   - **Name:** `SURYADENTAL_COOKIES`
   - **Value:** Cole o JSON completo do passo anterior
   - Marcar como **Sensitive** ✓
5. Click **Add**
6. Redeploy o projeto

## 3️⃣ Testar

Acesse o dashboard: https://projectz-m7api.vercel.app

Teste a validação de um cartão. Se funcionar, verá status **LIVE** ou **DIE**.

Se receber erro de autenticação, os cookies expiraram. Repita o passo 1.

---

## 🔄 Fluxo de Validação

```
Dashboard → POST /api/pagarme_scan 
  ↓
Backend obtém URL do tokenizador (suryadental GraphQL)
  ↓
Tokeniza cartão na Mundipagg
  ↓
Envia token para suryadental salvar (SaveCustomerCard mutation)
  ↓
Retorna: LIVE (sucesso) | DIE (cartão recusado) | ERROR (falha de rede/auth)
```

---

## 🛠️ Troubleshooting

| Erro | Causa | Solução |
|------|-------|--------|
| `SURYADENTAL_COOKIES nao configurada` | Variável não está na Vercel | Siga o passo 2 |
| `JSON invalido` | Formato errado do JSON | Copie exatamente como no passo 1 |
| `Autenticacao invalida` | Cookies expiraram | Recapture com script (passo 1) |
| `Nenhum cartao valido` | Formato incorreto | Use: `numero\|mes\|ano\|cvv` |

---

## 📌 Notas

- Cookies expiram ~24h. Recapture quando começar a receber erros de autenticação
- Use cartões de teste (não reais)
- Máximo 100 cartões por requisição
- Resultados incluem tempo de processamento (ms)
