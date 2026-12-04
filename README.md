# ProjectZ M7 API

API de validação de cartões via Pagarme/Mundipagg (suryadental.com.br).

## Projeto Vercel

**URL**: `https://projectz-m7api.vercel.app`

## Endpoints

### POST /api/pagarme_scan

Valida lista de cartões.

**Request:**
```json
{
    "cards": [
        "4111111111111111|12|2025|123",
        "5555555555554444|06|2026|456"
    ]
}
```

**Response:**
```json
{
    "results": [
        {
            "linha": "4111111111111111|12|2025|123",
            "status": "LIVE",
            "mensagem": "LIVE — mastercard final 1111",
            "tempo_ms": 1234
        },
        {
            "linha": "5555555555554444|06|2026|456",
            "status": "DIE",
            "mensagem": "DIE — Não foi possível salvar o cartão",
            "tempo_ms": 2456
        }
    ]
}
```

## Fluxo de Validação

1. **GET** `/graphql` (suryadental) → obtem URL de tokenizador
2. **POST** tokenizador (Mundipagg) → tokeniza cartão
3. **POST** `/graphql` (suryadental) → valida com SaveCustomerCard
4. Retorna **LIVE** (sucesso) ou **DIE** (recusado)

## Autenticação

Requer captura de cookies do suryadental.com.br:

```bash
# Primeira execução abre navegador para login
# Faça login/aceite cookies, depois pressione ENTER
```

Cookies são capturados automaticamente e reutilizados.

## Desenvolvimento Local

```bash
# Instalar dependências
pip install -r requirements.txt

# Testar endpoint
curl -X POST http://localhost:3000/api/pagarme_scan \
  -H "Content-Type: application/json" \
  -d '{"cards": ["4111111111111111|12|2025|123"]}'
```

## Status

- ✅ Integração com suryadental
- ✅ Captura interativa de cookies
- ⏳ Deploy no Vercel
- ⏳ Testes end-to-end
