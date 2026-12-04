"""
base_gateway.py
================
Classe base abstrata para todos os gateways (Strategy Pattern).
Define o contrato obrigatório que todo gateway deve implementar.
"""

from abc import ABC, abstractmethod
from typing import Any, Dict, Optional, Tuple
import requests
import time


class BaseGateway(ABC):
    """
    Contrato base para gateways de pagamento/checkout.

    Atributos de configuracao (cada gateway define os seus):
      - name: identificador usado pela API e pela fabrica (ex.: "cielo_za2")
      - label: nome exibido no painel

    Cada gateway concreto (UFC/Stripe, Cielo, etc.) deve implementar:
      - prepare_request(data): parsing da lista e montagem do payload/headers
      - analyze_response(response): análise da resposta HTTP
      - execute(data): método de conveniência para enviar a requisição
    """

    # Nome curto do gateway, usado pela Factory
    name: str = "base"

    label: str = ""

    def __init__(self, endpoint: str, timeout: int = 15) -> None:
        self.endpoint: str = endpoint
        self.timeout: int = timeout

    # ------------------------------------------------------------------ #
    # Métodos abstratos (contrato)
    # ------------------------------------------------------------------ #
    @abstractmethod
    def prepare_request(self, data: str) -> Tuple[Optional[Dict[str, Any]], Dict[str, str]]:
        """
        Processa a linha da lista e monta o payload + headers.

        Args:
            data: linha bruta (ex: "nome|email|cpf|cartao|mes|ano|cvv")

        Returns:
            (payload, headers) prontos para requests.post().
            Retorna (None, {}) se a linha for inválida.
        """

    @abstractmethod
    def analyze_response(self, response: requests.Response) -> Tuple[str, str]:
        """
        Analisa a resposta HTTP e devolve (status, mensagem).

        Status possíveis:
          - 'live'     → resposta "aprovada"/"aprovado"
          - 'die'      → resposta "reprovada"/"reprovado"
          - 'blocked'  → qualquer outra resposta / rate limit / token invalido
          - 'error'    → erro técnico (não trava o loop)
        """

    # ------------------------------------------------------------------ #
    # Métodos de utilidade (concretos)
    # ------------------------------------------------------------------ #
    def execute(
        self,
        data: str,
        retries: int = 2,
    ) -> Dict[str, Any]:
        """
        Dispara a requisição usando o payload/headers gerados por prepare_request.

        Retorna dict com: status, mensagem, http_status, tempo_ms.
        Nunca lança exceção — qualquer erro vira status 'error' com mensagem descritiva.
        """
        start = __import__('time').time()
        try:
            payload, headers = self.prepare_request(data)
            if payload is None:
                return {
                    "status": "ERROR",
                    "mensagem": "Invalid data format",
                    "http_status": None,
                    "tempo_ms": None,
                }
        except Exception as exc:  # parsing falhou
            return {
                "status": "ERROR",
                "mensagem": f"Prepare error: {type(exc).__name__}",
                "http_status": None,
                "tempo_ms": None,
            }

        last_exc: Optional[Exception] = None
        for attempt in range(retries + 1):
            try:
                response = requests.post(
                    self.endpoint,
                    data=payload,           # form-urlencoded na subclasse
                    headers=headers,
                    timeout=self.timeout,
                )
                elapsed = (__import__('time').time() - start) * 1000
                status, message = self.analyze_response(response)
                return {
                    "status": status.upper(),
                    "mensagem": message,
                    "http_status": response.status_code,
                    "tempo_ms": round(elapsed, 2),
                }

            except requests.exceptions.Timeout as exc:
                last_exc = exc
            except requests.exceptions.ConnectionError as exc:
                last_exc = exc
            except requests.exceptions.RequestException as exc:
                last_exc = exc
            except Exception as exc:  # qualquer outra coisa inesperada
                last_exc = exc

        # Esgotou as tentativas — não trava o loop
        elapsed = (time.time() - start) * 1000
        return {
            "status": "ERROR",
            "mensagem": f"Request failed after retries: {type(last_exc).__name__ if last_exc else 'unknown'}",
            "http_status": None,
            "tempo_ms": round(elapsed, 2),
        }
