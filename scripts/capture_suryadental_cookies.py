#!/usr/bin/env python3
"""
Captura cookies de sessão do suryadental.com.br usando Playwright.

Uso:
    python scripts/capture_suryadental_cookies.py

O navegador abrirá automaticamente. Faça login no suryadental e pressione ENTER no terminal.
Os cookies serão exibidos em formato JSON pronto para colar na Vercel.
"""

import json
import sys

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print("❌ Playwright não instalado. Execute:")
    print("   pip install playwright")
    print("   playwright install chromium")
    sys.exit(1)


def capture_cookies():
    """Captura cookies do suryadental após login."""
    with sync_playwright() as p:
        # Abre navegador
        browser = p.chromium.launch(headless=False)
        page = browser.new_page()

        print("🌐 Abrindo suryadental.com.br...")
        page.goto("https://www.suryadental.com.br/")

        print("\n📝 Faça login no navegador que abriu.")
        print("⏱️  Após fazer login, volte ao terminal e pressione ENTER...\n")

        input()  # Aguarda ENTER

        # Extrai cookies
        cookies = page.context.cookies()
        browser.close()

        # Formata como dict
        cookies_dict = {cookie["name"]: cookie["value"] for cookie in cookies}

        if not cookies_dict:
            print("❌ Nenhum cookie encontrado. Verifique se fez login.")
            return None

        print("✅ Cookies capturados!\n")
        print("📋 Cole este JSON na variável de ambiente SURYADENTAL_COOKIES da Vercel:")
        print("=" * 70)
        print(json.dumps(cookies_dict, indent=2))
        print("=" * 70)
        print()
        print("🔗 Link para configurar na Vercel:")
        print("   https://vercel.com/integrations/environment-variables")

        return cookies_dict


if __name__ == "__main__":
    capture_cookies()
