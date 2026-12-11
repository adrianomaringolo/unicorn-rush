# Publicar na Google Play — checklist

Diferente da App Store, a Google Play **aceita o PWA** — embrulhado numa
*Trusted Web Activity* (TWA). Há dois caminhos:

| | **Capacitor** (recomendado) | **TWA** (Bubblewrap / PWABuilder) |
| --- | --- | --- |
| O que é | os arquivos do jogo dentro do app | o app abre o site, em tela cheia, no Chrome do aparelho |
| Sem internet | sempre (os arquivos estão no app) | só depois da primeira abertura (o service worker) |
| Atualização | por update na loja | cada deploy na Vercel já chega |
| Voz (`speechSynthesis`) | **não existe na WebView** — precisa de plugin | funciona (é o Chrome) |
| Junto com o iOS | o mesmo projeto Capacitor da [App Store](publicar-app-store.md) | só Android |

Se o jogo também vai para a App Store, o **Capacitor** é o caminho: um projeto
só, o jogo inteiro no aparelho e as mesmas mudanças de código para as duas
lojas. A TWA é mais rápida de pôr no ar, mas o app fica preso ao site — e
leva junto tudo o que o site carrega, inclusive o analytics.

Os itens com ⚠️ são os que barrariam o jogo hoje, ou o deixariam quebrado:

- a **voz** não fala dentro da WebView do Android (Capacitor);
- o **botão voltar** do Android fecha o app em vez de voltar de tela;
- o **Vercel Analytics** (`src/main.js`), num app para crianças.

**Ordem sugerida:** criar a conta logo — a de pessoa física exige **14 dias
de teste fechado com 12 pessoas** antes de poder publicar, e esse relógio
é o caminho mais longo. Enquanto isso, as mudanças de código (seções 3 e
4), e o teste fechado já com o jogo de verdade.

---

## 1. Conta e ferramentas

- [ ] **Conta no Google Play Console**: taxa única de US$ 25. Pode ser
      pessoal ou de organização (esta pede o número D-U-N-S).
- [ ] **Verificação de identidade** (documento e, na conta pessoal,
      confirmação do celular). Pode levar alguns dias.
- [ ] ⚠️ **Conta pessoal nova:** antes de publicar, é obrigatório um **teste
      fechado com pelo menos 12 testadores, ativos por 14 dias seguidos**.
      Só depois o Console libera o pedido de acesso à produção. A conta de
      organização não tem essa exigência.
- [ ] **Android Studio** atualizado e um **celular Android de verdade** —
      de preferência um simples e antigo, que é o que muita criança usa.

## 2. Embrulhar o jogo (Capacitor)

- [ ] Adicionar a plataforma Android ao mesmo projeto Capacitor do iOS
      (`webDir` com `index.html`, `src/`, `vendor/`, `assets/`, `style.css`).
- [ ] Deixar fora do app o que é de desenvolvimento: `/modelos`, `/pintar`
      (se for só ferramenta), `scripts/`, `docs/` e os `_teste.html`.
- [ ] Definir o **application ID** (por exemplo
      `dev.adrianomaringolo.unicornrush`) — o mesmo do iOS ajuda. Depois de
      publicado, ele **nunca mais muda**.
- [ ] **Ícone adaptável** (camada da frente + fundo). O
      `icon-maskable-512.png` serve de ponto de partida: a Uni no centro, o
      fundo roxo estendido até a borda.
- [ ] **Tela de abertura** (*splash*): no Android 12+ é o ícone centralizado
      num fundo de cor só.
- [ ] Mirar a **versão do Android que a Play exige** (*target API level*).
      Ela sobe todo ano, em agosto — conferir no Console qual vale agora.
- [ ] Gerar o pacote no formato **Android App Bundle (`.aab`)** e ativar o
      **Play App Signing** (a Google guarda a chave de assinatura). Guardar
      bem a chave de *upload*.

## 3. Ajustes no jogo para rodar dentro do app

- [ ] ⚠️ **Voz:** a WebView do Android **não tem** `speechSynthesis`. Sem
      ajuste, o jogo fica mudo (as falas da história, dos botões, das
      figurinhas). Usar um plugin de texto-para-fala do Capacitor e fazer
      o `speech.js` escolher entre ele e o do navegador.
- [ ] ⚠️ **Botão voltar** (o gesto ou a tecla do Android): tem de fazer o
      mesmo que a seta ← do jogo — fechar o cartão, voltar ao lobby, pausar
      a corrida —, e só no lobby sair do app. Sem isso, a criança fecha o
      jogo sem querer no meio de uma corrida.
- [ ] **Service worker:** dentro do app não precisa (os arquivos já estão no
      aparelho). O jogo deve seguir normalmente sem ele.
- [ ] **Save:** o `localStorage` da WebView sobrevive, mas some se alguém
      limpar os dados do app. Passar o `storage.js` para o *Preferences* do
      Capacitor (o mesmo do iOS) e ativar o **backup automático** do
      Android, para o progresso voltar num celular novo.
- [ ] **Som:**
  - [ ] parar a música quando o app vai para segundo plano, chega uma
        ligação ou a tela apaga — e voltar depois;
  - [ ] conferir o volume com os botões laterais (mídia, não toque).
- [ ] **Vibração:** no Android ela funciona (`haptics.js`). Conferir se a
      permissão `VIBRATE` entrou no app.
- [ ] **Tela cheia de borda a borda:** a partir do Android 15 o app desenha
      por baixo das barras do sistema. Conferir se o `safe-area-inset` chega
      à WebView — nem sempre chega, e aí o HUD fica embaixo da câmera ou da
      barra de gestos.
- [ ] **Orientação:** em pé, deitado ou os dois — marcar no manifesto do
      Android.
- [ ] **Desempenho:** o ponto mais delicado no Android. Testar num celular
      de entrada (2 a 3 GB de memória): fluidez da pista, aquecimento depois
      de 10 minutos e tempo para abrir. Pode valer uma qualidade gráfica mais
      leve quando o aparelho é fraco.
- [ ] **Tablets e Chromebooks:** testar numa tela grande, se o jogo for para
      eles.
- [ ] **Sem internet:** jogar em modo avião, do começo ao fim.

## 4. ⚠️ Regras de app para crianças (Política para Famílias)

Ao declarar que o público inclui crianças, o app entra na **Política para
Famílias** da Google:

- [ ] **Tirar o Vercel Analytics** da versão do app. Em app para crianças,
      só entram SDKs de dados e anúncios certificados para Famílias, e
      qualquer coleta tem de ser declarada. Sem analytics, o jogo pode dizer
      que **não coleta nada**.
- [ ] **Barreira para os pais** (*parental gate*) antes dos links do cartão
      *Sobre* (site, GitHub) e da tela dos adultos, que apaga o progresso.
      A Google não exige como a Apple, mas é o recomendado, e é a mesma
      mudança do iOS.
- [ ] **Sem anúncios e sem compras** — o jogo já é assim, o que simplifica
      tudo.
- [ ] Opcional: inscrever no **Aprovado por professores** (*Teacher
      Approved*), que dá destaque na aba Crianças da Play.

## 5. Declarações no Play Console (seção "Conteúdo do app")

- [ ] **Política de privacidade** numa URL pública — **obrigatória** em app
      para crianças. A mesma da App Store serve: o jogo não coleta nada, não
      tem anúncios, guarda o progresso só no aparelho e usa a voz do próprio
      aparelho.
- [ ] **Público-alvo:** marcar as faixas etárias (por exemplo 5 anos ou
      menos, 6 a 8, 9 a 12). Isso aciona a Política para Famílias.
- [ ] **Segurança dos dados** (*Data safety*): "nenhum dado coletado,
      nenhum dado compartilhado" — que só é verdade sem o analytics.
- [ ] **Classificação do conteúdo**: o questionário da IARC. Sem violência
      nem nada sensível, deve sair "Livre" (L).
- [ ] **Anúncios:** declarar que o app não tem anúncios.
- [ ] **Acesso ao app:** declarar que tudo funciona sem login.
- [ ] As outras declarações do Console (app de notícias, de governo, de
      saúde, financeiro…): "não".

## 6. Página na Play Store

- [ ] **Nome** (até 30 caracteres), **descrição curta** (até 80) e
      **descrição completa** (até 4.000), em português e em inglês.
- [ ] **Ícone de 512×512** (PNG, até 1 MB).
- [ ] **Imagem de destaque de 1024×500** — obrigatória: aparece no topo da
      página e nas vitrines. Por exemplo a Uni correndo na pista com o
      arco-íris, sem texto pequeno.
- [ ] **Capturas de tela** de celular (pelo menos 2; o ideal são 4 a 8, em
      pé ou deitado). E de tablet, se o jogo for para tablets. Bons momentos:
  - [ ] o lobby;
  - [ ] a corrida, em duas pistas diferentes;
  - [ ] os enfeites;
  - [ ] o álbum;
  - [ ] a pintura.
- [ ] **Vídeo** (opcional): um link do YouTube. Dá para partir de
      `assets/video`.
- [ ] **Categoria:** Jogos → *Casual* ou *Educativo*, e as tags que o Console
      sugere.
- [ ] **E-mail de contato** (obrigatório, aparece na página) e site.
- [ ] **Países** e **preço**: grátis, sem compras no app.

## 7. Teste e envio

- [ ] **Teste interno:** subir o `.aab` e instalar em alguns aparelhos da
      família — sai na hora, sem revisão.
- [ ] **Teste fechado** com os **12 testadores por 14 dias** (conta pessoal).
      Eles precisam aceitar o convite pela Play e manter o app instalado.
      Bom momento para ouvir as crianças.
- [ ] Pedir **acesso à produção** no Console: ele pergunta como foi o teste
      e o que mudou com ele.
- [ ] Enviar para a **produção**. A primeira revisão costuma levar de alguns
      dias a uma semana; app para crianças pode levar mais.
- [ ] Se quiser ir com cuidado: liberar primeiro para uma porcentagem dos
      usuários (*lançamento gradual*) e aumentar aos poucos.

## 8. Depois de publicado

- [ ] O `versionCode` (número inteiro, sempre maior a cada envio) e o
      `versionName` (o que aparece para quem joga) passam a ser os oficiais.
      O `npm run bump` deve atualizar também o projeto Android, junto com o
      iOS, para o cartão *Sobre* continuar dizendo a verdade.
- [ ] Ficar de olho no **Android Vitals** do Console: travamentos e "app
      não responde" baixam o app nas buscas.
- [ ] Todo ano, em agosto, a Play sobe a versão mínima do Android exigida:
      atualizar o projeto antes do prazo, ou as atualizações param de ser
      aceitas.
