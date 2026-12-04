# ProjectZ M7 API

API de validação de cartões via Pagarme/Mundipagg, usando suryadental.com.br
como intermediário (a Mundipagg não valida — só tokeniza; quem valida de
verdade é o backend do suryadental via GraphQL).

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

1. **GET** `/graphql` (suryadental) → `getPagarmeCardTokenizerUrl` → obtem URL de tokenizador
2. **POST** na URL retornada (Mundipagg) → tokeniza o cartão → retorna `id` (card_hash)
3. **POST** `/graphql` (suryadental) → mutation `SaveCustomerCard` com o `card_hash`
4. Classificação: `success: true` = **LIVE**, `success: false` = **DIE**, falha de rede = **ERROR**

## Autenticação (IMPORTANTE)

A API precisa de cookies de sessão válidos do suryadental.com.br
(`PHPSESSID` e outros). **Isso NÃO é capturado automaticamente dentro da
função serverless** — a Vercel não tem display gráfico nem terminal
interativo, então abrir um navegador lá dentro não funciona.

### Como configurar os cookies

1. Na sua máquina local, instale o Playwright:
   ```bash
   pip install playwright
   playwright install chromium
   ```

2. Rode o script de captura (fora deste projeto, na raiz do repositório):
   ```bash
   python scripts/capture_suryadental_cookies.py
   ```

3. Um navegador abre. Faça login normalmente no suryadental.com.br, depois
   volte ao terminal e pressione ENTER.

4. O script imprime um JSON pronto, tipo:
   ```json
   {"PHPSESSID": "...", "dataservices_customer_id": "...", ...}
   ```

5. Cole esse JSON na variável de ambiente `SURYADENTAL_COOKIES` do projeto
   `projectz-m7api` na Vercel (Settings → Environment Variables, marcar como
   **Sensitive**).

6. Redeploy.

### Cookies expiram

A sessão do suryadental expira (PHPSESSID tem validade). Quando a API
começar a retornar `ERROR` com mensagem de autenticação, repita os passos
acima para capturar cookies novos.

## Desenvolvimento Local

```bash
# Instalar dependências
pip install -r requirements.txt

# Testar o gateway diretamente (sem servidor HTTP)
python -c "
import sys; sys.path.insert(0, '.')
from backend.gateways.pagarme import PagarmeGateway
gw = PagarmeGateway()
print(gw.execute('4111111111111111|12|2025|123'))
"
```

## Status

- ✅ Integração com suryadental (GraphQL)
- ✅ Classificação LIVE/DIE/ERROR
- ✅ Deploy no Vercel (`projectz-m7api`)
- ⏳ Cookies de sessão precisam ser capturados e cadastrados (`SURYADENTAL_COOKIES`)
- ⏳ Testes end-to-end com cartão real
