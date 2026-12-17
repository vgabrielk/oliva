// =====================================================================
//  oliva-dados.js — CÓPIA DE RESERVA do conteúdo do site.
//  O conteúdo de verdade é editado no painel /admin (Supabase).
//  Este arquivo só é usado se o Supabase estiver fora do ar ou vazio.
// =====================================================================
window.OLIVA = {

  // ---------------------------------------------------------------
  // Contato (rodapé de todas as páginas)
  // ---------------------------------------------------------------
  contato: {
    email: 'luisafelix.designer@gmail.com',
    whatsapp: '5551995081719',        // só números, com 55 + DDD
    instagram: 'https://www.instagram.com/',  // troque pelo link do seu perfil
    linkedin: 'https://www.linkedin.com/'     // troque pelo link do seu perfil
  },

  // ---------------------------------------------------------------
  // Projetos (grade do portfólio + página de cada projeto)
  //
  // formato: 'banner'   → retângulo horizontal, ocupa a linha toda
  //          'quadrado' → bloco menor; dois ficam lado a lado
  // A grade segue a ordem desta lista. Para o padrão do layout
  // (banner, 2 quadrados, banner, 2 quadrados...) organize assim.
  //
  // capa:   imagem (ou vídeo .mp4/.webm) que aparece na grade
  // midias: retângulos empilhados na página do projeto, de cima
  //         para baixo. Pode ser imagem ou vídeo (.mp4/.webm).
  // slug:   nome usado no link (sem espaços nem acentos)
  // naHero: true → aparece no slide do topo da página inicial
  // hero:   imagem/vídeo do slide (vazio = usa a capa)
  // heroOrdem: ordem no slide
  // ---------------------------------------------------------------
  projetos: [
    {
      slug: 'secret-garden',
      titulo: 'Secret Garden',
      formato: 'banner',
      capa: '/assets/oliva/secret-garden-banner.jpg',
      naHero: true, hero: '/assets/oliva/secret-garden-banner.jpg', heroOrdem: 2,
      midias: [
        '/assets/oliva/secret-garden-banner.jpg',
        '/assets/oliva/secret-garden-icones.jpg',
        '/assets/oliva/secret-garden-cores.jpg'
      ]
    },
    {
      slug: 'natal',
      titulo: 'Projeto de Natal',
      formato: 'quadrado',
      capa: '/assets/oliva/natal-foto.jpg',
      midias: [
        '/assets/oliva/natal-foto.jpg'
      ]
    },
    {
      slug: 'group',
      titulo: 'Group',
      formato: 'quadrado',
      capa: '/assets/oliva/group.jpg',
      midias: [
        '/assets/oliva/group.jpg'
      ]
    },
    {
      slug: 'vita-lenta',
      titulo: 'Vita Lenta',
      formato: 'banner',
      capa: '/assets/oliva/vita-lenta-banner.jpg',
      naHero: true, hero: '/assets/oliva/vita-lenta-banner.jpg', heroOrdem: 1,
      midias: [
        '/assets/oliva/vita-lenta-1.jpg',
        '/assets/oliva/vita-lenta-2.jpg',
        '/assets/oliva/vita-lenta-3.jpg',
        '/assets/oliva/vita-lenta-4.jpg'
      ]
    }
  ]
};
