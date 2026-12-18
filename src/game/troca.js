// A troca de corações por chaves e por baús, na aba "Trocar" da loja. As
// regras, sem tela (a tela está em telas/loja.js).
//
// Os corações são a moeda dos enfeites; as chaves, a de unicórnios, pistas
// e poderes; o baú arco-íris guarda um prêmio sorteado (ver missao.js).
// Trocar deixa um dinheiro virar o outro — para quem já tem todos os
// enfeites, ou quer chaves antes de jogar mais.
export const TROCAS = {
  chave: { preco: 50, emoji: '🔑' },
  bau: { preco: 500, emoji: '🎁' },
};

// Troca corações pelo item, direto no save. Devolve `false` (sem mexer em
// nada) se o item não existe ou faltam corações.
export function trocarCoracoes(save, tipo) {
  const troca = TROCAS[tipo];
  const tenho = save.enfeites?.coracoes || 0;
  if (!troca || tenho < troca.preco) return false;
  save.enfeites.coracoes = tenho - troca.preco;
  if (tipo === 'chave') save.stats.keys = (save.stats.keys || 0) + 1;
  else save.baus = (save.baus || 0) + 1;
  return true;
}
