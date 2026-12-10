// O relógio do tempo de jogo por dia (ver "Tempo de jogo por dia" em
// storage.js e as telas em telas/tempo.js).
//
// Conta o tempo em que o jogo está **aberto e à vista**, em qualquer tela —
// correr, pintar, olhar o álbum é tudo tempo de tela. Com o jogo escondido
// (outra aba, celular bloqueado, app em segundo plano) não conta. Também
// não conta no modo teste, que é coisa de adulto conferindo o jogo.
//
// A cada passo soma o que passou desde o último (no máximo PASSO_MAXIMO:
// se o aparelho dormiu e o intervalo atrasou, o buraco não vira tempo
// jogado) e chama `aoMudar`, que decide se avisa ou bloqueia.
import { somarTempo, isTestMode } from './storage.js';

const PASSO = 5000;            // ms entre uma conta e outra
const PASSO_MAXIMO = 15;       // segundos

let ultimo = null;
let intervalo = null;

export function iniciarRelogio(aoMudar) {
  if (intervalo || typeof document === 'undefined') return;
  const contar = () => {
    const agora = Date.now();
    const visivel = document.visibilityState === 'visible';
    if (ultimo !== null && visivel && !isTestMode()) {
      const segundos = Math.min(PASSO_MAXIMO, (agora - ultimo) / 1000);
      if (segundos > 0) somarTempo(segundos);
    }
    ultimo = visivel ? agora : null;
    aoMudar();
  };
  ultimo = Date.now();
  intervalo = setInterval(contar, PASSO);
  // Voltou a ficar à vista: confere na hora (pode ter virado o dia, ou o
  // adulto pode ter dado mais tempo em outra aba) e recomeça a contar daqui.
  document.addEventListener('visibilitychange', () => {
    ultimo = document.visibilityState === 'visible' ? Date.now() : null;
    if (ultimo) aoMudar();
  });
}
