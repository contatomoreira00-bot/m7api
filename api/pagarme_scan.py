"""
api/pagarme_scan.py
===================
Endpoint de validacao de cartoes via Pagarme/Mundipagg (suryadental).

POST /api/pagarme_scan
{
    "cards": ["4111111111111111|12|2025|123", ...]
}

Response:
{
    "results": [
        {
            "linha": "4111111111111111|12|2025|123",
            "status": "LIVE",  // LIVE, DIE, ERROR
            "mensagem": "LIVE — mastercard final 1111",
            "tempo_ms": 1234
        },
        ...
    ]
}
"""

import json
import sys
import time
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, '.')

from backend.gateways.pagarme import PagarmeGateway


def _build_response(status_code: int, body: dict) -> dict:
    """Monta resposta HTTP padrão."""
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Cache-Control": "no-cache",
            "X-Content-Type-Options": "nosniff",
        },
        "body": json.dumps(body),
    }


def _handle_scan(request_body: dict) -> dict:
    """
    Processa lista de cartoes.
    """
    cards = request_body.get("cards", [])
    if not isinstance(cards, list) or not cards:
        return _build_response(400, {"error": "cards deve ser lista nao vazia"})

    if len(cards) > 100:
        return _build_response(400, {"error": "maximo 100 cartoes por requisicao"})

    # Inicializa gateway
    try:
        gw = PagarmeGateway()
    except Exception as e:
        return _build_response(503, {"error": f"gateway indisponivel: {str(e)}"})

    results = []
    for linha in cards:
        if not isinstance(linha, str):
            results.append({
                "linha": str(linha),
                "status": "ERROR",
                "mensagem": "Linha deve ser string",
            })
            continue

        try:
            result = gw.execute(linha)
            results.append({
                "linha": linha,
                "status": result.get("status", "ERROR"),
                "mensagem": result.get("mensagem", ""),
                "resumo": result.get("resumo", ""),
                "tempo_ms": result.get("tempo_ms", 0),
            })
        except Exception as e:
            results.append({
                "linha": linha,
                "status": "ERROR",
                "mensagem": "Erro ao processar cartao",
                "tempo_ms": 0,
            })

    return _build_response(200, {"results": results})


def _legacy_handler(request: dict) -> dict:
    """Handler principal."""
    if request["method"] == "OPTIONS":
        return {
            "statusCode": 204,
            "headers": {"Content-Type": "text/plain"},
            "body": "",
        }

    if request["method"] != "POST":
        return _build_response(405, {"error": "Metodo nao permitido"})

    try:
        body = request.get("body", {})
        if isinstance(body, str):
            body = json.loads(body) if body else {}
        return _handle_scan(body)
    except json.JSONDecodeError:
        return _build_response(400, {"error": "JSON invalido"})
    except Exception as e:
        return _build_response(500, {"error": f"Erro interno: {str(e)}"})


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        self._handle_request()

    def do_OPTIONS(self):
        self._handle_request()

    def _handle_request(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        try:
            body_dict = json.loads(body) if body else {}
        except json.JSONDecodeError:
            body_dict = {}

        request = {
            "method": self.command,
            "headers": self.headers,
            "body": body_dict,
        }

        result = _legacy_handler(request)

        self.send_response(result.get("statusCode", 200))
        for name, value in result.get("headers", {}).items():
            self.send_header(name, value)
        self.end_headers()

        body_out = result.get("body", "")
        if isinstance(body_out, str):
            body_out = body_out.encode("utf-8")
        self.wfile.write(body_out)
