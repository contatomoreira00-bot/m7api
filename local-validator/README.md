# Validador Manual — Site Local

Interface web (rodando em `localhost`) para validar cartões, em vez dos prompts de terminal do
`validate-cards-manual.js`. Continua precisando rodar na sua máquina — nenhum site hospedado
consegue abrir um Chrome no seu computador — mas depois de ligar o servidor uma vez, tudo o mais
acontece numa página bonita no navegador.

## Instalação (uma vez)

```powershell
cd local-validator
npm install
npx playwright install chromium
```

## Uso

```powershell
npm start
```

Isso deixa um terminal aberto rodando o servidor (não feche essa janela enquanto usa). Abra no
navegador:

```
http://localhost:3001
```

1. Cole os cartões (um por linha, `numero|mes|ano|cvv`)
2. Clique em **"Iniciar Validação"**
3. Um Chrome separado abre (controlado pelo script)
4. Se precisar, a página pede: **"Faça login"** → faça login na janela do Chrome → clique em
   **"Já fiz login"**
5. Para cada cartão: a página mostra **"Resolva o reCAPTCHA"** → clique em "Não sou um robô" no
   Chrome → volte à página e clique em **"Já resolvi o captcha"**
6. Resultados aparecem na tabela conforme avança, com botão para baixar em JSON no final

A sessão de login fica salva em `local-validator/.browser-profile/` (nunca vai para o git), igual
no script de terminal — então da próxima vez que rodar `npm start`, provavelmente não vai pedir
login de novo.

## Por que ainda precisa do `npm start`

Esse processo é o que efetivamente abre e controla o Chrome na sua máquina. Não tem como pular
essa etapa com um site hospedado (Vercel, etc.) — só o processo rodando localmente tem acesso ao
seu navegador. O `npm start` é o único passo de terminal que sobra; o resto é tudo pela página web.
