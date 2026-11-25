// Usuários de demonstração e o que cada tipo pode acessar
const USERS = {
  admin:     { senha: 'admin123',  nome: 'Administrador', papel: 'admin' },
  atendente: { senha: 'aten123',   nome: 'Maria',         papel: 'atendente' },
  medico:    { senha: 'medico123', nome: 'Dr. João',      papel: 'medico' }
};

// Abas: b = Buscar, a = Agendar, r = Relatório diário
const PERMISSOES = {
  admin:     ['b', 'a', 'r'],
  atendente: ['b', 'a'],
  medico:    ['b', 'r']
};

const NOME_PAPEL = { admin: 'Administrador', atendente: 'Atendente', medico: 'Médico' };

(function () {
  const $ = id => document.getElementById(id);

  function aplicar(login) {
    window.usuarioAtual = login;   // usado pelo assistente de ajuda
    const u = USERS[login];
    const liberadas = PERMISSOES[u.papel];

    $('login').classList.add('hide');
    $('userbar').classList.remove('hide');
    $('uinfo').textContent = u.nome === NOME_PAPEL[u.papel] ? u.nome : u.nome + ' · ' + NOME_PAPEL[u.papel];

    // esconde as abas que esse tipo de usuário não pode usar
    document.querySelectorAll('.tabs button').forEach(b => {
      b.classList.toggle('hide', !liberadas.includes(b.dataset.t));
    });
    // abre a primeira aba permitida
    document.querySelector('.tabs button[data-t="' + liberadas[0] + '"]').click();
  }

  function entrar() {
    const login = $('lu').value.trim().toLowerCase();
    const u = USERS[login];
    if (!u || u.senha !== $('lp').value) {
      $('lerr').textContent = 'Usuário ou senha incorretos.';
      return;
    }
    try{sessionStorage.setItem('usuario', login);}catch(e){}
    $('lerr').textContent = '';
    aplicar(login);
  }

  $('lgo').addEventListener('click', entrar);
  $('lp').addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });
  $('logout').addEventListener('click', () => {
    try{sessionStorage.removeItem('usuario');}catch(e){}
    location.reload();
  });

  // se já estava logado nesta aba, entra direto
  let salvo = null; try{salvo = sessionStorage.getItem('usuario');}catch(e){}
  if (salvo && USERS[salvo]) aplicar(salvo);
})();
