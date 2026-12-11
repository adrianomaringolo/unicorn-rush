// Pedacinhos de texto que várias telas usam.
import { idioma, t } from './i18n.js';

// Segundos para a tela de evoluir poderes: "9s" quando fecha redondo, "12,8s"
// quando não — a vírgula (ou o ponto, em inglês) só aparece quando precisa.
export function formatSegundos(s) {
  const arredondado = Math.round(s * 10) / 10;
  if (Number.isInteger(arredondado)) return String(arredondado);
  const separador = idioma() === 'en' ? '.' : ',';
  return arredondado.toFixed(1).replace('.', separador);
}

// O nome de um perfil é digitado por quem joga (ou por um adulto, por ele) —
// diferente do resto do texto do jogo, que já nasce seguro. Usado no
// atributo `value` do campo de nome e na grade de perfis do trocador.
const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ENTIDADES[c]);
}

// O nome de um perfil para mostrar na tela, já seguro para HTML. Perfil sem
// nome aparece como "Amiguinho".
export function nomeDoPerfil(perfil) {
  return perfil?.name ? escapeHtml(perfil.name) : t('Amiguinho');
}
