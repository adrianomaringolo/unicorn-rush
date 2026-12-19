// A nova chance: quando a corrida acaba por falta de vidas, quem tem
// corações na carteira dos enfeites pode pagar para continuar de onde parou
// — com a vida cheia e um escudo. As regras, sem tela (a tela e a volta à
// pista estão em Game.js, `oferecerChance` e `usarChance`).
export const CHANCE = {
  preco: 300,       // corações da carteira
  vidas: 3,         // volta com a vida cheia
  porCorrida: 1,    // uma só por corrida: a segunda queda é o fim mesmo
};

// Dá para pagar agora? `usadas` é quantas chances esta corrida já gastou.
export function podeComprarChance(save, usadas = 0) {
  return usadas < CHANCE.porCorrida && (save.enfeites?.coracoes || 0) >= CHANCE.preco;
}

// Cobra os corações direto no save. Devolve `false` (sem mexer em nada) se
// já usou a chance desta corrida ou faltam corações.
export function comprarChance(save, usadas = 0) {
  if (!podeComprarChance(save, usadas)) return false;
  save.enfeites.coracoes -= CHANCE.preco;
  return true;
}
