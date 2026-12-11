# Publicar na App Store — checklist

A App Store **não aceita site nem PWA**: o jogo precisa ir dentro de um app
nativo. O caminho mais simples para este projeto (HTML + three.js, sem
build) é o **[Capacitor](https://capacitorjs.com)**, que põe os arquivos do
jogo dentro de um app iOS — e o jogo roda sem internet.

Os itens com ⚠️ são os que a Apple barraria hoje num jogo infantil:

- o **Vercel Analytics** (`src/main.js`);
- os **links para fora** no cartão *Sobre* (`showAbout`, em `Game.js`), sem
  barreira para os pais;
- a **tela dos adultos** (`showGrownUps`), que qualquer criança abre.

**Ordem sugerida:** primeiro a seção 4 (analytics e barreira dos pais) e o
save da seção 3 — são mudanças no código. Depois o embrulho com o Capacitor
e o TestFlight. Os documentos e a página da loja dá para fazer em paralelo,
enquanto as crianças testam.

---

## 1. Conta e ferramentas

- [ ] **Apple Developer Program**: US$ 99 por ano. Pode ser como pessoa
      física (aí o seu nome aparece como vendedor) ou como empresa (aparece
      o nome dela, mas é preciso ter o número D-U-N-S).
- [ ] **Xcode** atualizado no Mac e um **iPhone de verdade** para testar — o
      simulador não basta para som, voz e desempenho.
- [ ] No App Store Connect:
  - [ ] aceitar o contrato de apps gratuitos (*Free Apps Agreement*);
  - [ ] preencher a declaração de comerciante da União Europeia (*trader
        status*). Sem ela, o jogo não é publicado na UE.

## 2. Embrulhar o jogo (Capacitor)

- [ ] Criar o projeto Capacitor com a pasta do jogo como `webDir`: ele copia
      `index.html`, `src/`, `vendor/`, `assets/` e `style.css`.
- [ ] Deixar fora do app o que é de desenvolvimento: `/modelos`, `/pintar`
      (se for só ferramenta), `scripts/`, `docs/` e os `_teste.html`.
- [ ] Definir o **Bundle ID** (por exemplo `dev.adrianomaringolo.unicornrush`)
      e o nome que aparece embaixo do ícone.
- [ ] **Ícone de 1024×1024**, sem transparência e sem cantos arredondados (a
      Apple arredonda). Pode sair do ícone novo (v0.56.2).
- [ ] **Tela de abertura** (*splash*) no lugar do carregamento da web.

## 3. Ajustes no jogo para rodar dentro do app

- [ ] **Service worker:** dentro do app do Capacitor no iOS ele não funciona
      — e não precisa, porque os arquivos já estão no aparelho. O jogo deve
      seguir normalmente quando o registro falhar.
- [ ] **Save:** o `localStorage` dentro do app pode ser apagado pelo iOS
      quando falta espaço — e perder corações e enfeites é o pior defeito
      possível para uma criança. Passar o `storage.js` para o *Preferences*
      do Capacitor, ou pelo menos espelhar o save nele.
- [ ] **Som:**
  - [ ] música e efeitos com a chave de silencioso ligada e desligada;
  - [ ] app indo para segundo plano: a música tem de parar e voltar.
- [ ] **Voz (`speechSynthesis`):** testar se ela fala dentro do app, em
      português e em inglês.
- [ ] **Vibração:** o `navigator.vibrate` não existe no iOS. Usar o plugin de
      *Haptics* do Capacitor, ou deixar como está.
- [ ] **Bordas da tela:** `viewport-fit=cover` e `safe-area-inset` já
      existem. Conferir a ilha dinâmica, a barrinha de baixo e o modo deitado.
- [ ] **Orientação:** decidir se o jogo aceita em pé, deitado ou os dois, e
      marcar isso no Xcode.
- [ ] **iPad:** decidir se vai para iPad. Se for, testar os tamanhos de tela
      e fazer capturas de iPad.
- [ ] **Desempenho:** testar num iPhone antigo (iPhone 11 ou SE): fluidez da
      pista, memória e aquecimento depois de 10 minutos jogando.
- [ ] **Sem internet:** jogar em modo avião, do começo ao fim.

## 4. ⚠️ Regras de app infantil

Se o jogo entrar na categoria **Kids** — e vale a pena, porque ele é para
crianças —, as regras ficam mais rígidas:

- [ ] **Tirar o Vercel Analytics** da versão do app. Na categoria Kids,
      analytics de terceiros praticamente não é aceito. Na web ele pode
      continuar.
- [ ] **Barreira para os pais** (*parental gate*) antes de:
  - [ ] os links do cartão *Sobre* (site, GitHub);
  - [ ] a tela dos adultos, que permite apagar o progresso.

  Por exemplo "quanto é 7 × 8?" com teclado numérico, ou "segure 3
  segundos": algo que um adulto resolve e uma criança pequena não.
- [ ] **Não colher nenhum dado.** O jogo já não colhe: sem conta, sem login,
      sem compras — o que simplifica muito o resto.
- [ ] **Faixa etária da categoria Kids:** até 5, 6 a 8 ou 9 a 11 anos. "6 a
      8" parece o ponto certo.

## 5. Documentos obrigatórios

- [ ] **Política de privacidade** numa URL pública (por exemplo
      `adrianomaringolo.dev/unicornrush/privacidade`), dizendo que o jogo não
      coleta nada, não tem anúncios, guarda o progresso só no aparelho e usa
      a voz do próprio aparelho.
- [ ] **URL de suporte**: uma página com um e-mail de contato.
- [ ] **Rótulo de privacidade** no App Store Connect: "Dados não coletados"
      — que só é verdade sem o analytics.
- [ ] **Questionário de classificação etária**: sem violência nem nada
      sensível, deve sair na faixa mais baixa.
- [ ] **Criptografia na exportação:** marcar que o app não usa criptografia
      própria (`ITSAppUsesNonExemptEncryption = NO` no `Info.plist`).

## 6. Página na App Store

- [ ] **Nome** (até 30 caracteres) e **subtítulo** (até 30), por exemplo
      "Corrida mágica de unicórnios".
- [ ] **Descrição e palavras-chave** em português e em inglês, já que o jogo
      tem os dois idiomas.
- [ ] **Capturas de tela** de iPhone no tamanho grande atual (6,9"), e de
      iPad (13") se ele for para iPad. Bons momentos:
  - [ ] o lobby;
  - [ ] a corrida, em duas pistas diferentes;
  - [ ] os enfeites;
  - [ ] o álbum;
  - [ ] a pintura.
- [ ] **Vídeo de prévia** (opcional, mas ajuda muito em jogo). Dá para partir
      de `assets/video`.
- [ ] **Categoria:** Jogos, subcategoria *Família* ou *Infantil*, e a
      categoria Kids.
- [ ] **Preço:** grátis, sem compras dentro do app.

## 7. Teste e envio

- [ ] Gerar o arquivo do app no Xcode (*Archive*) e enviar para o App Store
      Connect.
- [ ] **TestFlight:** instalar no aparelho de algumas crianças e famílias por
      uma ou duas semanas — o melhor teste que existe para este jogo.
- [ ] **Notas para o revisor:** jogo infantil offline, sem login, e onde fica
      a barreira dos pais.
- [ ] Enviar para revisão. Costuma levar de 1 a 3 dias; se vier recusado, a
      resposta diz a regra, e dá para corrigir e reenviar.

## 8. Depois de publicado

- [ ] O número do app (*Version* e *Build* no Xcode) passa a ser o oficial.
      O `npm run bump` deve atualizar também o projeto iOS, para o cartão
      *Sobre* continuar dizendo a verdade.
- [ ] Cada atualização passa por revisão de novo: enfeites e pistas novas
      chegam por update, e não mais por deploy na Vercel.
