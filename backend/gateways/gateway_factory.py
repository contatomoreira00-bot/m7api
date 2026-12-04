"""
gateway_factory.py
====================
Factory + Registry para instanciar gateways dinamicamente.

Uso:
    from gateways import GatewayFactory
    gw = GatewayFactory.create("cielo_za")
    status, msg, http_code, ms = gw.execute("4532|12|30|123|...|...")
"""

from __future__ import annotations

import importlib
import inspect
import os
import pkgutil
from typing import Any, Dict, Type

from .base_gateway import BaseGateway


# Registry simples: nome curto -> classe do gateway
_REGISTRY: Dict[str, Type[BaseGateway]] = {}


def register_gateway(cls: Type[BaseGateway]) -> Type[BaseGateway]:
    """
    Decorator / função para registrar um gateway no registry.

    Pode ser usado como:
        @register_gateway
        class MeuGateway(BaseGateway):
            name = "meu"
    """
    if not inspect.isclass(cls) or not issubclass(cls, BaseGateway):
        raise TypeError(f"{cls!r} não herda de BaseGateway")

    if not getattr(cls, "name", None) or cls.name == "base":
        raise ValueError(
            f"{cls.__name__} precisa definir um atributo `name` único"
        )

    _REGISTRY[cls.name.lower()] = cls
    return cls


def _auto_discover() -> None:
    """
    Auto-importa todos os módulos do pacote `gateways/`,
    fazendo com que os @register_gateway rodem no import.
    """
    import gateways as _pkg  # noqa: WPS433

    for mod_info in pkgutil.iter_modules(_pkg.__path__):
        mod_name = mod_info.name
        if mod_name in ("base_gateway", "gateway_factory"):
            continue
        importlib.import_module(f"gateways.{mod_name}")


def list_gateways() -> Dict[str, Type[BaseGateway]]:
    """Retorna o registro atual de gateways."""
    if not _REGISTRY:
        _auto_discover()
    return dict(_REGISTRY)


class GatewayFactory:
    """
    Cria instâncias de gateways a partir do nome curto.
    """

    @staticmethod
    def available() -> list[str]:
        """Lista os nomes de gateways disponíveis."""
        return sorted(list_gateways().keys())

    @staticmethod
    def create(name: str, **kwargs: Any) -> BaseGateway:
        """
        Cria a instância do gateway pelo nome.

        Args:
            name: nome curto do gateway (ex: 'cielo_za')
            **kwargs: parâmetros repassados ao construtor do gateway
                      (ex: endpoint, timeout, client_secret, merchant_id...)

        Raises:
            ValueError: se o gateway não estiver registrado.
        """
        if not _REGISTRY:
            _auto_discover()

        key = name.lower().strip()
        cls = _REGISTRY.get(key)
        if cls is None:
            available = ", ".join(sorted(_REGISTRY.keys())) or "(nenhum)"
            raise ValueError(
                f"Gateway '{name}' não encontrado. Disponíveis: {available}"
            )
        return cls(**kwargs)
