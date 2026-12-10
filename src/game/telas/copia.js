// A cópia de segurança do progresso, no cantinho dos adultos: guardar todos
// os perfis num arquivo e restaurar de um arquivo (o que vai dentro e as
// regras estão em storage.js, "Cópia de segurança").
//
// Guardar usa o "compartilhar" do aparelho quando ele aceita arquivo
// (celular: mandar para o Drive, para o WhatsApp, salvar em Arquivos); no
// computador, baixa o arquivo. Restaurar pergunta antes, porque troca
// **tudo** o que está no aparelho pelo que veio na cópia.
//
// Estes métodos são do Game (`this` é o jogo): ficam aqui só para o
// Game.js não ser um arquivo só de milhares de linhas. O Game.js os acopla
// à classe com Object.assign(Game.prototype, …).
import { sfx } from '../audio.js';
import { exportarCopia, importarCopia, problemaDaCopia } from '../storage.js';
import { t, idioma } from '../i18n.js';
import { VERSION } from '../version.js';
import { escapeHtml } from '../Game.js';

export const metodosDaCopia = {
  async guardarCopia() {
    const dados = exportarCopia(VERSION);
    const dia = dados.feitaEm.slice(0, 10);
    const nome = `unicornrush-copia-${dia}.json`;
    const texto = JSON.stringify(dados);
    const arquivo = typeof File === 'function' ? new File([texto], nome, { type: 'application/json' }) : null;
    const baixar = () => {
      const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
      const link = Object.assign(document.createElement('a'), { href: url, download: nome });
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };
    try {
      if (arquivo && navigator.canShare?.({ files: [arquivo] })) {
        try {
          await navigator.share({ files: [arquivo], title: t('Cópia do UnicornRush') });
        } catch (erro) {
          // Fechar a janela de compartilhar sem escolher nada não é erro.
          if (erro?.name === 'AbortError') return;
          // O aparelho recusou compartilhar: baixa o arquivo.
          baixar();
        }
      } else {
        baixar();
      }
      sfx.pick();
      this.ui.toast(t('💾 Cópia pronta: {nome}', { nome }));
    } catch {
      this.ui.toast(t('Não deu para guardar a cópia'));
    }
  },

  restaurarCopia() {
    const entrada = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    entrada.addEventListener('change', async () => {
      const arquivo = entrada.files?.[0];
      if (!arquivo) return;
      let dados = null;
      try { dados = JSON.parse(await arquivo.text()); } catch { /* não é JSON */ }
      if (problemaDaCopia(dados)) {
        sfx.deny();
        this.ui.toast(t('📂 Este arquivo não é uma cópia do UnicornRush'));
        return;
      }
      this.showConfirmarCopia(dados);
    });
    entrada.click();
  },

  showConfirmarCopia(dados) {
    this.screen = 'copia';
    const quando = new Date(dados.feitaEm);
    const data = Number.isNaN(quando.getTime())
      ? '?'
      : quando.toLocaleDateString(idioma() === 'en' ? 'en-US' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    const perfis = dados.perfis.list
      .map((p) => `<span class="copia-perfil">${p.avatar || ''} ${escapeHtml(p.name || t('Amiguinho'))}</span>`).join('');
    this.ui.showOverlay({
      title: t('📂 Restaurar cópia'),
      text: t('Cópia de {data}. Tudo o que está neste aparelho vai ser trocado por ela:', { data }),
      html: `<div class="copia-perfis">${perfis}</div>`,
      buttons: [
        {
          label: t('📂 Sim, restaurar'),
          huge: true,
          onClick: () => {
            if (!importarCopia(dados)) {
              sfx.deny();
              this.ui.toast(t('📂 Este arquivo não é uma cópia do UnicornRush'));
              return;
            }
            location.reload();
          },
        },
        { label: t('Agora não'), secondary: true, onClick: () => this.showGrownUps() },
      ],
      back: () => this.showGrownUps(),
    });
  },
};
