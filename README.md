# Push To Talk Radio

Crie um aplicativo Web Progressivo (PWA) estilo rádio comunicador Push-to-Talk (Nextel / Walkie-Talkie) chamado "Nextel PTT".
1. Design e Interface (Mobile-First):
• Use um tema escuro tático/industrial (tons de cinza chumbo, preto fosco e detalhes em laranja ou verde neon).
• A tela deve caber perfeitamente em celulares sem precisar rolar a página (100dvh).
• Topo: Seletor de canais (ex: Canal 01 - Geral, Canal 02 - Operacional, Canal 03 - Equipe) com opção de criar canal privado com senha, além de um botão para ativar/desativar o áudio (necessário para desbloquear o som no navegador mobile).
• Visor Digital (estilo LCD/rádio): Mostre o nome do canal ativo, o status atual ("AGUARDANDO", "TRANSMITINDO..." em vermelho ou "RECEBENDO DE [NOME]..." em verde), e um visualizador de ondas sonoras (waveforms) animado durante a fala.
• Lista de Usuários Online: Mostre os operadores conectados no canal atual com um indicador de status (online/falando).
• Área Inferior: Um botão central gigante e ergonômico de "SEGURE PARA FALAR" (PTT) que funcione tanto com toque na tela (onTouchStart / onTouchEnd) quanto com o mouse, vibrando levemente o celular (navigator.vibrate) ao pressionar e soltar.
2. Efeitos Sonoros:
• Gere via Web Audio API (sem depender de arquivos externos) os clássicos bips de rádio: um bip curto agudo ao pressionar o botão PTT e o clássico "Roger Beep" (bip duplo) ao soltar o botão ou ao finalizar uma transmissão recebida.
3. Funcionalidades e Lógica:
• Tela inicial simples para o usuário digitar seu Nome de Operador / Indicativo (ex: QRA) antes de entrar no rádio.
• Implemente a gravação de áudio pelo microfone (MediaRecorder) enquanto o botão PTT estiver pressionado, e prepare toda a estrutura de estado para envio e reprodução automática via Supabase Realtime e Storage.
• Inclua uma opção "Manter tela ligada" usando a API WakeLock do navegador para evitar que o celular bloqueie durante o uso.
4. Configuração PWA:
• Configure o manifest.json, meta tags para iOS/Android e um Service Worker básico para que o app possa ser instalado na tela inicial do celular em modo tela cheia (standalone).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/170d2145-823c-4518-9ea7-b2677b7e52b5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
