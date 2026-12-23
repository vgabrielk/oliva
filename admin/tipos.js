// Blocos que podem ser adicionados às páginas e os campos de cada um no painel.
// O desenho de cada bloco no site fica em /js/blocos.js.
const S = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;

const TITULO = { k: 'titulo', t: 'linha', nome: 'Título' };
const TAM = { k: 'tam', t: 'opcoes', nome: 'Tamanho do título', padrao: 'm', op: [['p', 'P'], ['m', 'M'], ['g', 'G']] };
const FONTE = { k: 'fonte', t: 'fonte', nome: 'Fonte do título' };
const TEXTO = { k: 'texto', t: 'area', nome: 'Texto' };
const BOTAO = [{ k: 'botao', t: 'linha', nome: 'Botão', dica: 'Vazio = sem botão', ph: 'Falar comigo' }, { k: 'link', t: 'link', nome: 'O botão abre' }];
const ALINHAR = { k: 'alinhar', t: 'opcoes', nome: 'Alinhamento', padrao: '', op: [['', 'Esquerda'], ['centro', 'Centro']], visual: true };
export const VISUAL = [
  { k: 'fundo', t: 'cor', nome: 'Fundo', padrao: '', op: [['', 'Branco', '#fff'], ['lima', 'Lima', 'var(--cor-lima)'], ['lavanda', 'Lavanda', 'var(--cor-lavanda)'], ['roxo', 'Roxo', 'var(--cor-roxo)']] },
  { k: 'ar', t: 'opcoes', nome: 'Respiro', padrao: '', op: [['pouco', 'Pouco'], ['', 'Normal'], ['muito', 'Muito']] }
];

export const TIPOS = {
  texto: {
    desc: 'Título e parágrafos', icone: S('<path d="M5 6h14M5 11h14M5 16h9"/>'), novo: { titulo: '', texto: '', layout: 'lado' },
    campos: [TITULO, TEXTO, { k: 'layout', t: 'opcoes', nome: 'Posição do título', padrao: '', op: [['lado', 'Ao lado do texto'], ['', 'Em cima']] }, ALINHAR, TAM, FONTE, ...BOTAO]
  },
  imagem: {
    desc: 'Uma foto ou vídeo curto', icone: S('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 16-5-5-8 8"/>'), novo: { url: '', legenda: '' },
    campos: [{ k: 'url', t: 'midia', nome: 'Imagem ou vídeo' }, { k: 'cel', t: 'midia', nome: 'Versão de celular', dica: 'Opcional' }, { k: 'largura', t: 'opcoes', nome: 'Largura', padrao: '', op: [['media', 'Média'], ['', 'Normal'], ['tela', 'Tela toda']] }, { k: 'legenda', t: 'linha', nome: 'Legenda', dica: 'Opcional' }, { k: 'alt', t: 'linha', nome: 'Descrição da imagem', dica: 'Para o Google e leitores de tela' }]
  },
  imagem_texto: {
    desc: 'Foto de um lado, texto do outro', icone: S('<rect x="3" y="5" width="8" height="14" rx="1.5"/><path d="M14 8h7M14 12h7M14 16h4"/>'), novo: { url: '', titulo: '', texto: '' },
    campos: [{ k: 'url', t: 'midia', nome: 'Imagem ou vídeo' }, { k: 'cel', t: 'midia', nome: 'Versão de celular', dica: 'Opcional' }, { k: 'lado', t: 'opcoes', nome: 'Imagem fica à', padrao: '', op: [['', 'Esquerda'], ['direita', 'Direita']] }, TITULO, TEXTO, TAM, FONTE, ...BOTAO]
  },
  galeria: {
    desc: 'Várias imagens em grade', icone: S('<rect x="3" y="4" width="8" height="7" rx="1"/><rect x="13" y="4" width="8" height="7" rx="1"/><rect x="3" y="13" width="8" height="7" rx="1"/><rect x="13" y="13" width="8" height="7" rx="1"/>'), novo: { itens: [], colunas: 3 },
    campos: [{ k: 'itens', t: 'midias', nome: 'Imagens' }, { k: 'colunas', t: 'opcoes', nome: 'Colunas', padrao: 3, op: [[1, '1'], [2, '2'], [3, '3'], [4, '4']] }, { k: 'proporcao', t: 'opcoes', nome: 'Formato', padrao: 'quadrada', op: [['quadrada', 'Quadrado'], ['paisagem', 'Deitado'], ['retrato', 'Em pé'], ['original', 'Original']] }, TITULO, TAM, FONTE, ALINHAR]
  },
  video: {
    desc: 'YouTube, Vimeo ou arquivo', icone: S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>'), novo: { url: '' },
    campos: [{ k: 'url', t: 'video', nome: 'Vídeo' }, { k: 'auto', t: 'liga', nome: 'Tocar sozinho, sem som (só para arquivo enviado)' }, TITULO, TAM, FONTE, ALINHAR]
  },
  chamada: {
    desc: 'Convite com botão', icone: S('<rect x="4" y="13" width="16" height="6" rx="3"/><path d="M6 5h12M8 9h8"/>'), novo: { titulo: '', texto: '', botao: 'Falar comigo', link: '/contato/', fundo: 'roxo', alinhar: 'centro', tam: 'g' },
    campos: [TITULO, TEXTO, ...BOTAO, ALINHAR, TAM, FONTE]
  },
  citacao: {
    desc: 'O que um cliente disse', icone: S('<path d="M10 7H5v6h4c0 2.5-1 3.500-3 4M19 7h-5v6h4c0 2.500-1 3.500-3 4"/>'), novo: { texto: '', autor: '', cargo: '' },
    campos: [{ k: 'texto', t: 'area', nome: 'Depoimento' }, { k: 'autor', t: 'linha', nome: 'Nome' }, { k: 'cargo', t: 'linha', nome: 'Cargo ou empresa' }, { k: 'url', t: 'midia', nome: 'Foto da pessoa', dica: 'Opcional' }, ALINHAR, TAM, FONTE]
  },
  perguntas: {
    desc: 'Lista que abre e fecha', icone: S('<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 16.500v.01"/>'), novo: { titulo: 'Perguntas frequentes', itens: [{ p: '', r: '' }] },
    campos: [TITULO, { k: 'itens', t: 'perguntas', nome: 'Perguntas' }, TAM, FONTE]
  },
  logos: {
    desc: 'Marcas de clientes', icone: S('<circle cx="6" cy="12" r="3"/><path d="M12 9h4v6h-4zM21 9l-2 6"/>'), novo: { itens: [] },
    campos: [{ k: 'itens', t: 'midias', nome: 'Logos', dica: 'PNG ou SVG com fundo transparente' }, TITULO, TAM, FONTE, ALINHAR]
  },
  letreiro: {
    desc: 'Texto passando na tela', icone: S('<path d="M3 8h18M3 16h18M7 12h10m-3-2 3 2-3 2"/>'), novo: { texto: '', tam: 'g', fundo: 'lima', ar: 'pouco' },
    campos: [{ k: 'texto', t: 'linha', nome: 'Texto', ph: 'Identidade visual · Embalagem' }, { k: 'vel', t: 'opcoes', nome: 'Velocidade', padrao: '', op: [['devagar', 'Devagar'], ['', 'Normal'], ['rapido', 'Rápido']] }, TAM, FONTE]
  },
  espaco: {
    desc: 'Respiro ou linha', icone: S('<path d="M4 5h16M4 19h16M12 9v6m-2-4 2-2 2 2m-4 2 2 2 2-2"/>'), novo: { alt: 'm' },
    campos: [{ k: 'alt', t: 'opcoes', nome: 'Altura', padrao: 'm', op: [['p', 'Baixa'], ['m', 'Média'], ['g', 'Alta']] }, { k: 'linha', t: 'liga', nome: 'Mostrar uma linha' }]
  }
};
// só o fundo faz sentido nestes
export const SEM_RESPIRO = ['espaco'];
