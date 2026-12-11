# Melhorias planejadas

Lista combinada em 9/12/2026. A ordem de trabalho escolhida foi **7 → 1 → 3 → 5**;
o resto fica para depois. Marque `[x]` quando terminar.

## 7. Organizar o código — feito
- [x] Tirar do `src/game/Game.js` (mais de 4 500 linhas) as telas que vivem
      sozinhas, cada uma no seu arquivo: álbum, enfeites, baú e loja.
- [x] Sem mudar nada do que a criança vê: só mudar de lugar.
- Ficou em `src/game/telas/` (álbum, enfeites, baú, loja e pintar); o
  `Game.js` caiu de 5 004 para ~4 040 linhas.
- [x] Segunda rodada (10/12/2026): trilha das fases, história, boas-vindas,
      perfis, cantinho dos adultos, escolhas (modo, grade, ficha, revelação)
      e a lição do Aprender também saíram; o `Game.js` ficou com ~2 290
      linhas, só a cena, a corrida e o lobby. `STATE` foi para
      `config.js` e os ajudantes de texto (`escapeHtml`, `formatSegundos`,
      `nomeDoPerfil`) para `src/game/texto.js`: as telas não importam mais
      nada do `Game.js`.

## 1. As outras telas pesadas abrirem leves, como a de enfeites — feito
- [x] Retratos dos unicórnios e das pistas: guardados no aparelho e lidos
      antes da primeira tela (abertura de ~6,5 s para ~1,5 s, CPU 4× lenta).
- [ ] Fotos do cenário da trilha e dos bichinhos (`getModelPhotos`,
      `getAmbiencePhotos`): medidas em ~0,2–0,3 s, ficaram para depois.
- [x] Álbum: fotos pela fila (chegam aos poucos) e guardadas no aparelho;
      as 22 prateadas não travam mais a abertura (eram ~2 s).
- Ver "Fotos dos modelos" no README.

## 3. Mais motivo para voltar ao álbum — feito
- [x] Aviso na bolha 📒 quando chega figurinha nova (número no selo, e a
      fitinha "Nova!" no álbum).
- [x] História arco-íris completa vira um livrinho de 4 páginas, narrado
      (botão 📖 Ler).
- [ ] Figurinha repetida vira algo — **não feito**: o sorteio (corrida e
      baú) só escolhe figurinha que falta, então repetida quase não existe.
      Só faz sentido se um dia elas passarem a repetir.

## 5. Não perder nada — feito
- [x] Cópia de segurança: "💾 Guardar cópia" e "📂 Restaurar cópia" no
      cantinho dos adultos (arquivo JSON com todos os perfis).
- [x] Aviso de versão nova: já existia ("✨ Chegou versão nova!").

## Tempo de jogo por dia — feito (pedido junto com o 5)
- [x] Limite diário por perfil, aviso aos 2 minutos, tela da Uni brincando
      de bola, portão de adulto com conta de vezes. Ver README, "Tempo de
      jogo por dia".

## Para depois

### 2. Medir num celular de verdade
- Ligar o celular por cabo e ver onde a corrida perde quadros (troca de
  pista, muitos itens, figurinha girando).
- Modo leve para aparelhos fracos: menos enfeites no cenário, sombras
  simples, resolução um pouco menor.

### 4. Enfeites mais fáceis de explorar
- Botão "tirar tudo".
- 2 ou 3 visuais salvos por unicórnio.
- Vitrine "o que comprar a seguir" (o mais barato que falta e quanto falta).
- Bônus ao completar um conjunto (camaleão, fogo…).


### 6. Acessibilidade
- Opção de letra maior.
- Narração de todos os botões.
- Contraste das cenas escuras (Noite, Caverna, Espaço).
