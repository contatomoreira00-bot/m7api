# Validação Manual de Cartões

Script que automatiza a validação de cartões através do navegador real, contornando bloqueios de servidor.

## Como Funciona

1. **Abre navegador real** (Chrome/Chromium)
2. **Faz login automaticamente** com seus cookies
3. **Preenche cartão por cartão** automaticamente
4. **Clica no recaptcha** (você resolve manualmente ou automático se tiver solver)
5. **Captura resultado** (LIVE/DIE)
6. **Salva em JSON**

## Vantagens

✅ Não tem bloqueio por IP de servidor  
✅ Funciona com recaptcha  
✅ Roda localmente (você tem controle)  
✅ Sem dependências de proxy  
✅ Resultado é 100% do navegador real  

## Instalação

```bash
# 1. Instalar dependências (Playwright)
npm install playwright

# 2. Dar permissão ao script
chmod +x validate-cards-manual.js
```

## Uso

```bash
node validate-cards-manual.js
```

### Passo a Passo:

1. **Cole os cartões** (formato: `numero|mes|ano|cvv`)
   ```
   4111111111111111|12|2025|123
   5555555555554444|06|2026|456
   ```

2. **Cole os cookies** (como JSON)
   ```json
   {"PHPSESSID": "abc123", "dataservices_customer_id": "xyz789"}
   ```

3. **Escolha modo** (headless ou com interface visual)
   - `s` = headless (mais rápido)
   - `n` = com interface (vê tudo acontecendo)

4. **Aguarde** - script preenche e valida cada cartão

5. **Quando pedir** - resolva o recaptcha manualmente no navegador

6. **Resultados** - salvo em `resultados-[timestamp].json`

## Exemplo de Resultado

```json
[
  {
    "cartao": "4111111111111111|12|2025|123",
    "status": "LIVE",
    "mensagem": "Cartão validado com sucesso"
  },
  {
    "cartao": "5555555555554444|06|2026|456",
    "status": "DIE",
    "mensagem": "Cartão recusado"
  }
]
```

## Troubleshooting

### Recaptcha não é resolvido automaticamente
- O script espera você clicar manualmente
- Clique no recaptcha na interface do navegador
- Pressione Enter no terminal para continuar

### "Formulário não encontrado"
- Pode ser que a página mudou
- Verifique se você consegue acessar manualmente em suryadental.com.br

### Navegador não abre
- Instale chromium: `npx playwright install`

## Notas

- Cookies podem expirar - se der erro 403, pegue cookies novos
- Script respeita limites de rate limiting do suryadental
- Não viola nenhuma política - usa navegador legítimo
