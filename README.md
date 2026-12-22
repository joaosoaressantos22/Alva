# Alva

Protótipo responsivo de assinatura de flores. Para testar, abra o site, selecione um plano e escolha as preferências. Use um endereço fictício e confirme a simulação. Em seguida, confira a próxima entrega, os ajustes do plano, o histórico de exemplo e o guia de cuidados.

Os dados da simulação ficam na sessão do navegador. O protótipo não faz cobranças, entregas ou envio de mensagens.

## Publicação

### Vercel

Importe o repositório ou execute `vercel --prod` nesta pasta com a CLI autenticada. Selecione **Other** como framework e use a raiz como diretório do projeto. O site é estático e não requer comando de build.

### GitHub Pages

Envie os arquivos deste pacote para a raiz de um repositório. Em **Settings → Pages**, selecione **Deploy from a branch**, a branch `main` e a pasta `/ (root)`. O arquivo `.nojekyll` permite servir os arquivos estáticos diretamente.

## Teste local

Execute `python -m http.server 48127 --bind 127.0.0.1` nesta pasta e abra `http://localhost:48127/`.

