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
  // A grade segue a ordem desta lista. O layout da grade e o de cada
  // página de projeto são escolhidos no painel /admin → Editar site.
  // layout: 'empilhado' | 'colunas' | 'destaque' (página do projeto)
  //
  // capa:   imagem (ou vídeo .mp4/.webm) que aparece na grade
  // midias: retângulos empilhados na página do projeto, de cima
  //         para baixo. Pode ser imagem ou vídeo (.mp4/.webm).
  // slug:   nome usado no link (sem espaços nem acentos)
  // naHero: true → aparece no slide do topo da página inicial
  // hero:   imagem/vídeo do slide (vazio = usa a capa)
  // ---------------------------------------------------------------
  projetos: [
    {
      slug: 'secret-garden',
      titulo: 'Secret Garden',
      layout: 'empilhado',
      capa: '/assets/oliva/secret-garden-banner.jpg',
      naHero: true, hero: '/assets/oliva/secret-garden-banner.jpg',
      midias: [
        '/assets/oliva/secret-garden-banner.jpg',
        '/assets/oliva/secret-garden-icones.jpg',
        '/assets/oliva/secret-garden-cores.jpg'
      ]
    },
    {
      slug: 'natal',
      titulo: 'Projeto de Natal',
      layout: 'empilhado',
      capa: '/assets/oliva/natal-foto.jpg',
      midias: [
        '/assets/oliva/natal-foto.jpg'
      ]
    },
    {
      slug: 'group',
      titulo: 'Group',
      layout: 'empilhado',
      capa: '/assets/oliva/group.jpg',
      midias: [
        '/assets/oliva/group.jpg'
      ]
    },
    {
      slug: 'vita-lenta',
      titulo: 'Vita Lenta',
      layout: 'empilhado',
      capa: '/assets/oliva/vita-lenta-banner.jpg',
      naHero: true, hero: '/assets/oliva/vita-lenta-banner.jpg',
      midias: [
        '/assets/oliva/vita-lenta-1.jpg',
        '/assets/oliva/vita-lenta-2.jpg',
        '/assets/oliva/vita-lenta-3.jpg',
        '/assets/oliva/vita-lenta-4.jpg'
      ]
    }
  ]
};
