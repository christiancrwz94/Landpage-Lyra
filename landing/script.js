/* Lyra Dental — landing. Sem bibliotecas externas, sem rastreadores, sem coleta de dados. */

// ── Configuração (troque aqui) ───────────────────────────────────────────────
const LYRA_CONFIG = {
  // E-mail que recebe os contatos.
  email: 'contato@lyradental.com.br',
  // WhatsApp do suporte (só dígitos, com 55).
  whatsapp: '5524993132152',
};

const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Computador: os celulares desenhados ocupam no máximo 3/4 da altura da tela (e nunca mais que 640 px)
(function tamanhoDosCelulares() {
  const ajusta = () => document.documentElement.style.setProperty('--cel-zoom', (Math.min(640, window.innerHeight * 0.75) / 787).toFixed(3));
  ajusta();
  window.addEventListener('resize', ajusta, { passive: true });
})();

// Botões que abrem o e-mail com o assunto pronto
document.querySelectorAll('[data-email]').forEach((a) => {
  const assunto = encodeURIComponent(a.dataset.email || 'Quero conhecer o Lyra Dental');
  a.href = `mailto:${LYRA_CONFIG.email}?subject=${assunto}`;
});

// Botões que abrem o WhatsApp do suporte com a mensagem pronta
document.querySelectorAll('[data-whatsapp]').forEach((a) => {
  const texto = encodeURIComponent(`Olá! ${a.dataset.whatsapp || 'Quero conhecer o Lyra Dental.'}`);
  a.href = `https://wa.me/${LYRA_CONFIG.whatsapp}?text=${texto}`;
  a.target = '_blank';
  a.rel = 'noopener';
});

// Ano no rodapé
const ano = document.getElementById('ano');
if (ano) ano.textContent = new Date().getFullYear();

// Menu do celular
const toggle = document.querySelector('.menu-toggle');
const menu = document.getElementById('menu');
if (toggle && menu) {
  // Fundo levemente escurecido enquanto o menu está aberto (toque nele fecha o menu)
  const fundo = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'menu-fundo' }));
  const definir = (aberto) => {
    menu.classList.toggle('open', aberto);
    fundo.style.top = document.querySelector('.site-header').offsetHeight + 'px'; // o topo (logo) não escurece
    fundo.classList.toggle('on', aberto);
    toggle.setAttribute('aria-expanded', String(aberto));
  };
  toggle.addEventListener('click', () => definir(!menu.classList.contains('open')));
  fundo.addEventListener('click', () => definir(false));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => definir(false)));
}

// ── Tema claro/escuro: segue o celular, lembra a escolha e troca com onda circular ──
(function temaDaPagina() {
  const raiz = document.documentElement;
  const btn = document.getElementById('tema-btn');
  const meta = document.querySelector('meta[name="theme-color"]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'theme-color' }));
  const guardado = () => { try { return localStorage.getItem('lyra-tema'); } catch (e) { return null; } };
  const aplica = (t) => {
    raiz.setAttribute('data-tema', t);
    meta.content = t === 'escuro' ? '#111715' : '#f8f6ef';
    if (btn) btn.setAttribute('aria-label', t === 'escuro' ? 'Trocar para o tema claro' : 'Trocar para o tema escuro');
    document.dispatchEvent(new CustomEvent('lyra:tema', { detail: t }));
  };
  aplica(raiz.getAttribute('data-tema') === 'claro' ? 'claro' : 'escuro');

  let emAndamento = null; // troca de tema animada que ainda está rodando
  let alvo = null;         // último tema pedido (cliques seguidos valem pelo último)
  const troca = () => {
    aplica(alvo);
    try { localStorage.setItem('lyra-tema', alvo); } catch (e) { /* sem armazenamento: vale só nesta visita */ }
  };
  if (btn) btn.addEventListener('click', () => {
    const novo = raiz.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro';
    alvo = novo;
    if (reduzMovimento || !document.startViewTransition) { troca(); return; }
    // Clique antes da animação anterior acabar: encerra a anterior e troca na hora, sem nova animação.
    // Começar outra animação por cima fazia o navegador fotografar a tela em branco (o "flash" branco).
    if (emAndamento) { emAndamento.skipTransition(); troca(); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // Igual ao app: indo para o claro a nova tela ABRE a partir do botão;
    // indo para o escuro a tela clara FECHA (encolhe até o botão) e revela o escuro por baixo.
    const abre = novo === 'claro';
    raiz.setAttribute('data-vt', abre ? 'abre' : 'fecha');
    const t = document.startViewTransition(troca);
    emAndamento = t;
    let circulo = null;
    t.ready.then(() => {
      circulo = raiz.animate(
        { clipPath: abre
            ? [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`]
            : [`circle(${raio}px at ${x}px ${y}px)`, `circle(0px at ${x}px ${y}px)`] },
        // Abrir é o fechar ao contrário: começa devagar no botão e acelera (com a mesma curva, o círculo
        // já nascia quase do tamanho da tela e o efeito de abrir nem aparecia).
        { duration: 600, easing: abre ? 'cubic-bezier(.5,0,.75,0)' : 'cubic-bezier(.25,1,.5,1)', fill: 'forwards',
          pseudoElement: abre ? '::view-transition-new(root)' : '::view-transition-old(root)' }
      );
    }).catch(() => {});
    t.finished.finally(() => {
      // A animação fica presa ao <html> com fill 'forwards'; se não for cancelada, o círculo fechado (0px)
      // da troca anterior continua valendo na PRÓXIMA troca e esconde a tela antiga: era a tela branca.
      if (circulo) circulo.cancel();
      if (emAndamento !== t) return;
      emAndamento = null;
      raiz.removeAttribute('data-vt');
    });
  });

  // Se a pessoa nunca escolheu, acompanha mudanças do sistema
  const sistema = window.matchMedia('(prefers-color-scheme: dark)');
  const muda = (e) => { if (!guardado()) aplica(e.matches ? 'escuro' : 'claro'); };
  if (sistema.addEventListener) sistema.addEventListener('change', muda);
})();

// Cabeçalho ganha fundo ao rolar
const header = document.querySelector('.site-header');
const marcaScroll = () => header && header.classList.toggle('rolou', window.scrollY > 24);
marcaScroll();
window.addEventListener('scroll', marcaScroll, { passive: true });

// FAQ: abre um por vez
document.querySelectorAll('.faq-list details').forEach((d) => d.addEventListener('toggle', () => {
  if (!d.open) return;
  document.querySelectorAll('.faq-list details[open]').forEach((o) => { if (o !== d) o.removeAttribute('open'); });
}));

// Revelar blocos ao rolar
const observador = 'IntersectionObserver' in window
  ? new IntersectionObserver((itens) => {
      itens.forEach((i) => {
        if (!i.isIntersecting) return;
        i.target.classList.add('vista');
        observador.unobserve(i.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' })
  : null;
document.querySelectorAll('.reveal').forEach((el) => (observador ? observador.observe(el) : el.classList.add('vista')));

// Celulares do topo se mexem de leve com a rolagem (parallax)
if (!reduzMovimento) {
  const itens = [...document.querySelectorAll('.parallax')];
  let pendente = false;
  const atualizar = () => {
    pendente = false;
    const y = window.scrollY;
    if (y > 900) return;
    itens.forEach((el) => {
      const v = parseFloat(el.dataset.speed || '0.1');
      el.style.translate = `0 ${-(y * v).toFixed(1)}px`;
    });
  };
  window.addEventListener('scroll', () => { if (!pendente) { pendente = true; requestAnimationFrame(atualizar); } }, { passive: true });
}

// ── Demonstrações animadas ──────────────────────────────────────────────────
// Cada demonstração recebe uma "raiz": a própria seção da página ou a cópia que aparece
// dentro do painel dos cartões do topo (nas cópias, os ids viram data-id).
const por = (raiz, id) => raiz.querySelector('#' + id) || raiz.querySelector('[data-id="' + id + '"]');
const CANCELA = Symbol('cancela');

// Agenda inteligente: marca um horário, o paciente confirma pelo WhatsApp, o atendimento é concluído
function demoAgenda(raiz) {
  const app = por(raiz, 'demo-agenda');
  if (!app) return;
  const novo = por(app, 'ag-novo');
  const juliana = por(app, 'ag-juliana');
  const felipe = por(app, 'ag-felipe');
  const muda = (li, texto, classe) => {
    const p = li.querySelector('.ag-pill');
    p.classList.remove('st-ag', 'st-conf', 'st-aten', 'st-conc');
    p.classList.add(classe);
    p.querySelector('.t').textContent = texto;
  };

  if (reduzMovimento) {
    novo.classList.add('on');
    muda(juliana, 'Confirmado', 'st-conf');
    muda(felipe, 'Concluído', 'st-conc');
    return;
  }

  let rodando = false;
  let cancelado = false;
  const dorme = async (ms) => {
    await new Promise((r) => setTimeout(r, ms));
    if (cancelado) throw CANCELA;
  };
  function zera() {
    app.classList.remove('aviso');
    novo.classList.remove('on', 'toque');
    muda(juliana, 'Agendado', 'st-ag');
    muda(felipe, 'Confirmado', 'st-conf');
  }
  async function ciclo() {
    zera();
    await dorme(2200);                       // agenda do dia
    novo.classList.add('toque');             // toque no + às 10:30
    await dorme(750);
    novo.classList.add('on');                // horário marcado
    novo.classList.remove('toque');
    await dorme(2200);
    app.classList.add('aviso');              // paciente confirma pelo WhatsApp
    await dorme(1000);
    muda(juliana, 'Confirmado', 'st-conf');
    await dorme(2400);
    app.classList.remove('aviso');
    await dorme(900);
    muda(felipe, 'Concluído', 'st-conc');    // atendimento concluído
    await dorme(5500);
  }
  async function laco() {
    if (rodando) return;
    rodando = true;
    try { while (!cancelado) await ciclo(); } catch (e) { if (e !== CANCELA) throw e; }
    rodando = false;
  }
  new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (i.isIntersecting) { cancelado = false; laco(); } else { cancelado = true; }
    });
  }, { threshold: 0.35 }).observe(app);
}

// Financeiro: pagamento recebido atualiza o painel, cartão desconta a taxa sozinho, recibo em PDF
function demoFinanceiro(raiz) {
  const app = por(raiz, 'demo-financeiro');
  if (!app) return;
  const campo = (k) => app.querySelector('[data-k="' + k + '"]');
  // No computador, o notebook ao lado mostra a mesma tela grande e acompanha o celular
  const palco = app.closest('.fin-palco') || app;
  const nb = palco.querySelector('.nb-app');
  const todos = (k) => palco.querySelectorAll('[data-k="' + k + '"]');
  const ambos = (acao, ...classes) => { app.classList[acao](...classes); if (nb) nb.classList[acao](...classes); };
  if (nb && 'ResizeObserver' in window) {
    const tela = nb.parentElement;
    new ResizeObserver(() => {
      nb.style.setProperty('--nb-k', tela.clientWidth / 1000);
      palco.style.setProperty('--cel-k', (tela.clientWidth * 0.3) / 382); // celular ao lado do notebook do mesmo tamanho do topo: ~30% da largura da tela // celular do canto acompanha o notebook
    }).observe(tela);
  }
  const juliana = por(app, 'fin-juliana');
  const felipe = por(app, 'fin-felipe');
  const barra = campo('barra');
  const rolo = campo('rolo');
  // Desce a tela até o quadro pedido (sem passar do fim do conteúdo)
  function rolaAte(k) {
    let y = 0;
    if (k) {
      const max = rolo.scrollHeight - rolo.parentElement.clientHeight;
      y = Math.max(0, Math.min(campo(k).offsetTop - 4, max));
    }
    rolo.style.transform = y ? 'translateY(' + -y + 'px)' : '';
  }
  // Três momentos do mês (números fictícios); o lucro de outubro foi R$ 10.696
  const ESTADOS = [
    { ent: 18100, sai: 6120, rec: 2450, barra: 38 },
    { ent: 18450, sai: 6120, rec: 2100, barra: 42 },
    { ent: 19350, sai: 6147, rec: 1200, barra: 48 },
  ];
  const real = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  const variacao = (luc) => '↑ ' + Math.round((luc / 10696 - 1) * 100) + '% sobre outubro';
  let atual = ESTADOS[0];
  function mostra(e) {
    const luc = e.ent - e.sai;
    const poe = (k, t) => todos(k).forEach((el) => { el.textContent = t; });
    poe('ent', real(e.ent));
    poe('sai', real(e.sai));
    poe('rec', real(e.rec));
    poe('luc', real(luc));
    poe('var', variacao(luc));
  }
  const status = (li, recebido) => {
    const nome = li.id.replace('fin-', '');
    [li.querySelector('.fin-st'), ...palco.querySelectorAll('[data-st="' + nome + '"]')].forEach((st) => {
      st.className = 'fin-st ' + (recebido ? 'ok pisca' : 'pend');
      st.textContent = recebido ? 'Recebido' : 'Pendente';
    });
  };
  function vaiPara(i) {
    atual = ESTADOS[i];
    mostra(atual);
    barra.style.setProperty('--h', atual.barra + 'px');
  }

  // Notebook (computador): começa fechado e abre quando a seção chega ao meio da tela;
  // fecha de novo quando a seção sai da tela, para abrir outra vez na volta
  const notebook = palco.querySelector('.notebook');
  const noPc = () => !!notebook && getComputedStyle(notebook).display !== 'none';
  let abertoEm = 0;
  if (notebook && !reduzMovimento && 'IntersectionObserver' in window) {
    palco.classList.add('fechado');
    new IntersectionObserver((itens) => {
      itens.forEach((i) => {
        if (i.isIntersecting && palco.classList.contains('fechado')) { palco.classList.remove('fechado'); abertoEm = Date.now(); }
      });
    }, { rootMargin: '-38% 0px -38% 0px' }).observe(notebook);
    new IntersectionObserver((itens) => {
      itens.forEach((i) => { if (!i.isIntersecting) palco.classList.add('fechado'); });
    }).observe(palco);
  }

  if (reduzMovimento) {
    ambos('add', 'taxa', 'grafico');
    app.classList.add('parado');
    status(juliana, true);
    status(felipe, true);
    vaiPara(2);
    return;
  }

  let rodando = false;
  let cancelado = false;
  const dorme = async (ms) => {
    await new Promise((r) => setTimeout(r, ms));
    if (cancelado) throw CANCELA;
  };
  // Os números "sobem" até o valor novo
  async function anima(i, ms) {
    const de = atual;
    const para = ESTADOS[i];
    barra.style.setProperty('--h', para.barra + 'px');
    const t0 = performance.now();
    await new Promise((fim) => {
      function passo(t) {
        const p = Math.min(1, (t - t0) / ms);
        const k = 1 - Math.pow(1 - p, 3);
        const mix = (a) => de[a] + (para[a] - de[a]) * k;
        mostra({ ent: mix('ent'), sai: mix('sai'), rec: mix('rec') });
        if (p < 1 && !cancelado) requestAnimationFrame(passo); else fim();
      }
      requestAnimationFrame(passo);
    });
    atual = para;
    if (cancelado) throw CANCELA;
  }
  const aviso = (texto) => { campo('aviso').textContent = texto; app.classList.add('aviso'); };
  function zera() {
    app.classList.remove('aviso', 'recibo', 'compartilha', 'barras-proc', 'barras-pag');
    ambos('remove', 'taxa', 'grafico');
    rolaAte(null);
    if (nb) setTimeout(() => nb.classList.add('grafico'), 400); // o notebook redesenha o gráfico a cada volta
    juliana.classList.remove('toque');
    felipe.classList.remove('toque');
    status(juliana, false);
    status(felipe, false);
    vaiPara(0);
  }
  async function ciclo() {
    zera();
    await dorme(1200);                          // painel do mês
    juliana.classList.add('toque');             // marca o Pix da Juliana como recebido
    await dorme(450);
    status(juliana, true);
    juliana.classList.remove('toque');
    aviso('Pagamento de Juliana Prado registrado');
    await anima(1, 800);                        // entradas, lucro e a receber se atualizam
    await dorme(1000);
    app.classList.remove('aviso');
    await dorme(300);
    felipe.classList.add('toque');              // pagamento no cartão
    await dorme(450);
    status(felipe, true);
    felipe.classList.remove('toque');
    ambos('add', 'taxa');                       // a taxa da maquininha entra sozinha
    aviso('Taxa da maquininha descontada sozinha');
    await anima(2, 800);
    await dorme(1100);
    app.classList.remove('aviso');
    await dorme(300);
    app.classList.add('recibo');                // recibo da Juliana em PDF
    await dorme(1000);
    app.classList.add('compartilha');
    await dorme(1500);
    app.classList.remove('recibo', 'compartilha');
    await dorme(600);
    rolaAte('c-fluxo');                         // desce até o gráfico do mês
    await dorme(700);
    app.classList.add('grafico');               // barras sobem e a linha do resultado se desenha
    await dorme(3000);
    rolaAte('c-proc');                          // procedimentos que mais faturam
    await dorme(600);
    app.classList.add('barras-proc');
    await dorme(2000);
    rolaAte('c-pag');                           // como os pacientes pagam
    await dorme(600);
    app.classList.add('barras-pag');
    await dorme(2200);
    rolaAte(null);                              // volta ao topo
    await dorme(1200);
  }
  // No computador, a animação só começa depois que a tampa do notebook terminou de abrir
  async function esperaAbrir() {
    while (noPc() && palco.classList.contains('fechado')) await dorme(200);
    const falta = abertoEm + 1600 - Date.now();
    if (noPc() && falta > 0) await dorme(falta);
  }
  async function laco() {
    if (rodando) return;
    rodando = true;
    try { while (!cancelado) { await esperaAbrir(); await ciclo(); } } catch (e) { if (e !== CANCELA) throw e; }
    rodando = false;
  }
  new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (i.isIntersecting) { cancelado = false; laco(); } else { cancelado = true; }
    });
  }, { threshold: 0.35 }).observe(app);
}

// Evolução clínica por voz (texto sendo "ditado")
function demoVoz(raiz) {
  const cartao = por(raiz, 'demo-voz');
  const caixa = por(raiz, 'demo-texto');
  const tempo = por(raiz, 'demo-tempo');
  const estado = por(raiz, 'demo-estado');
  if (!caixa || !cartao) return;

  // Partes do texto; b = destaque azul
  const roteiro = [
    { t: 'Paciente relata sensibilidade no ' },
    { t: 'dente 16', b: true },
    { t: ' ao frio. Realizada ' },
    { t: 'restauração em resina composta', b: true },
    { t: ' nas faces ' },
    { t: 'mesial e oclusal', b: true },
    { t: '. Anestesia de ' },
    { t: '1,8 ml', b: true },
    { t: ' de lidocaína. Retorno em 15 dias.' },
  ];
  const htmlFinal = roteiro.map((p) => (p.b ? `<b>${p.t}</b>` : p.t)).join('');

  // Reserva a altura do texto completo, para o cartão não crescer enquanto "digita"
  const reserva = () => {
    caixa.style.minHeight = '';
    caixa.innerHTML = htmlFinal;
    caixa.style.minHeight = caixa.offsetHeight + 'px';
  };

  if (reduzMovimento) {
    caixa.innerHTML = htmlFinal;
    estado.textContent = 'Texto transcrito';
    return;
  }

  let rodando = false;
  let cancelado = false;
  const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

  async function uma() {
    reserva();
    caixa.innerHTML = '<span class="cursor"></span>';
    estado.textContent = 'Ouvindo…';
    let seg = 0;
    const relogio = setInterval(() => {
      seg += 1;
      tempo.textContent = `0:${String(seg).padStart(2, '0')}`;
    }, 1000);
    tempo.textContent = '0:00';

    let html = '';
    for (const parte of roteiro) {
      for (const letra of parte.t) {
        if (cancelado) { clearInterval(relogio); return; }
        html += parte.b ? `<b>${letra}</b>` : letra;
        caixa.innerHTML = html + '<span class="cursor"></span>';
        await dorme(34 + Math.random() * 26);
      }
    }
    clearInterval(relogio);
    estado.textContent = 'Texto transcrito';
    await dorme(4200);
  }

  async function laco() {
    if (rodando) return;
    rodando = true;
    while (!cancelado) await uma();
    rodando = false;
  }

  // Só roda quando a demonstração está visível (economiza bateria)
  new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (i.isIntersecting) { cancelado = false; laco(); } else { cancelado = true; }
    });
  }, { threshold: 0.35 }).observe(cartao);
}

// Odontograma por voz: o dentista fala, o Lyra marca o dente e lista o tratamento
function demoOdontograma(raiz) {
  const app = por(raiz, 'demo-odonto');
  if (!app) return;
  const fala = por(app, 'od-fala');
  const dente = (n) => app.querySelector(`.od-t[data-n="${n}"]`);
  const item = (n) => app.querySelector(`.od-lista li[data-n="${n}"]`);
  const DICA = fala.textContent;
  // No computador o celular é mais alto: entra um terceiro procedimento e o toque em "Criar Orçamento"
  const botao = por(app, 'od-btn');
  const noPc = () => !!botao && getComputedStyle(botao).display !== 'none';

  const marca = (n, canal) => {
    const d = dente(n);
    if (canal) d.classList.add('canal');
    d.classList.add('on');
    item(n).classList.add('on');
  };

  if (reduzMovimento) {
    marca(14); marca(15, true);
    if (noPc()) marca(46);
    fala.textContent = '“Dente 15, canal.”';
    fala.classList.add('ativa');
    app.classList.add('orc');
    return;
  }

  let rodando = false;
  let cancelado = false;
  const dorme = async (ms) => {
    await new Promise((r) => setTimeout(r, ms));
    if (cancelado) throw CANCELA;
  };
  async function dita(texto) {
    fala.classList.add('ativa');
    fala.textContent = '';
    for (const letra of texto) { fala.textContent += letra; await dorme(55); }
  }
  function zera() {
    app.classList.remove('ouvindo', 'orc');
    if (botao) botao.classList.remove('toque');
    app.querySelectorAll('.od-t').forEach((d) => d.classList.remove('on', 'canal'));
    app.querySelectorAll('.od-lista li').forEach((l) => l.classList.remove('on'));
    fala.classList.remove('ativa');
    fala.textContent = DICA;
  }

  async function ciclo() {
    zera();
    await dorme(2000);                                  // 1) odontograma inicial
    app.classList.add('ouvindo');                       // 2) microfone ligado
    await dita('“Dente 14, restauração média.”');
    await dorme(600);
    marca(14);                                          // 3) dente 14 e tratamento 1
    await dorme(1700);
    await dita('“Dente 15, canal.”');                   // 4) segundo procedimento
    await dorme(600);
    marca(15, true);
    if (noPc()) {
      await dorme(1500);
      await dita('“Dente 46, restauração simples.”');  // 5) terceiro procedimento, na arcada de baixo
      await dorme(600);
      marca(46);
    }
    app.classList.remove('ouvindo');
    await dorme(1900);
    if (noPc()) {
      botao.classList.add('toque');                     // toque em "Criar Orçamento"
      await dorme(450);
      botao.classList.remove('toque');
    } else {
      await dorme(450);
    }
    app.classList.add('orc');
    await dorme(6000);                                  // 6) resultado fica visível
    app.classList.remove('orc');
    await dorme(800);
  }

  async function laco() {
    if (rodando) return;
    rodando = true;
    try { while (!cancelado) await ciclo(); } catch (e) { if (e !== CANCELA) throw e; }
    rodando = false;
  }

  // Só anima quando está na tela; ao sair, para
  new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (i.isIntersecting) { cancelado = false; laco(); } else { cancelado = true; }
    });
  }, { threshold: 0.35 }).observe(app);
}

// WhatsApp (mensagens aparecem em sequência). "reinicia" toca a conversa de novo.
function demoWhats(raiz) {
  const demo = por(raiz, 'demo-wa');
  if (!demo) return;
  if (!('IntersectionObserver' in window)) { demo.classList.add('vista'); return; }
  let vis;
  // Toca a conversa ao entrar na tela e a zera quando sai por completo, para tocar de novo na próxima vez que aparecer.
  const observa = () => {
    vis = new IntersectionObserver((itens) => {
      itens.forEach((i) => {
        if (i.intersectionRatio >= 0.4) demo.classList.add('vista');
        else if (!i.isIntersecting) demo.classList.remove('vista');
      });
    }, { threshold: [0, 0.4] });
    vis.observe(demo);
  };
  observa();
  demo.reinicia = () => {
    vis.disconnect();
    demo.classList.remove('vista');
    void demo.offsetWidth;
    observa();
  };
}

// Estúdio de posts: escolhe as duas fotos, "Montar com IA" deixa o post pronto, troca o modelo e salva
function demoPosts(raiz) {
  const app = por(raiz, 'demo-posts');
  if (!app) return;
  const antes = por(app, 'ps-antes');
  const depois = por(app, 'ps-depois');
  const ia = por(app, 'ps-ia');
  const salvar = por(app, 'ps-salvar');
  const modelos = {
    classico: por(app, 'ps-m-classico'),
    elegante: por(app, 'ps-m-elegante'),
    marca: por(app, 'ps-m-marca'),
  };
  const modelo = (nome) => {
    app.classList.remove('m-elegante', 'm-marca');
    if (nome !== 'classico') app.classList.add('m-' + nome);
    Object.entries(modelos).forEach(([k, el]) => el.classList.toggle('on', k === nome));
  };

  if (reduzMovimento) {
    antes.classList.add('on');
    depois.classList.add('on');
    app.classList.add('ia');
    return;
  }

  let rodando = false;
  let cancelado = false;
  const dorme = async (ms) => {
    await new Promise((r) => setTimeout(r, ms));
    if (cancelado) throw CANCELA;
  };
  const toca = async (el, ms = 420) => {
    el.classList.add('toque');
    await dorme(ms);
    el.classList.remove('toque');
  };
  function zera() {
    app.classList.remove('ia', 'montando', 'aviso');
    antes.classList.remove('on', 'toque');
    depois.classList.remove('on', 'toque');
    [ia, salvar, ...Object.values(modelos)].forEach((el) => el.classList.remove('toque'));
    modelo('classico');
  }
  async function ciclo() {
    zera();
    await dorme(1400);
    await toca(antes);                       // escolhe a foto inicial
    antes.classList.add('on');
    await dorme(900);
    await toca(depois);                      // e a final
    depois.classList.add('on');
    await dorme(1300);
    await toca(ia);                          // Montar com IA
    app.classList.add('montando');
    await dorme(1400);
    app.classList.remove('montando');
    app.classList.add('ia');                 // sorriso enquadrado, etiquetas, selo e título
    await dorme(3000);
    await toca(modelos.elegante);            // outro modelo
    modelo('elegante');
    await dorme(2600);
    await toca(modelos.marca);               // cores da logo da clínica
    modelo('marca');
    await dorme(2600);
    await toca(salvar);                      // salva a imagem e copia a legenda
    app.classList.add('aviso');
    await dorme(2800);
    app.classList.remove('aviso');
    await dorme(2600);
  }
  async function laco() {
    if (rodando) return;
    rodando = true;
    try { while (!cancelado) await ciclo(); } catch (e) { if (e !== CANCELA) throw e; }
    rodando = false;
  }
  new IntersectionObserver((itens) => {
    itens.forEach((i) => {
      if (i.isIntersecting) { cancelado = false; laco(); } else { cancelado = true; }
    });
  }, { threshold: 0.35 }).observe(app);
}

function iniciarDemos(raiz) {
  demoAgenda(raiz);
  demoFinanceiro(raiz);
  demoVoz(raiz);
  demoOdontograma(raiz);
  demoWhats(raiz);
  demoPosts(raiz);
}
iniciarDemos(document);

// ── Cartões do topo: a seta abre a seção do recurso logo abaixo e fecha sozinha ao rolar ──
(function cartoesExpansiveis() {
  const grade = document.querySelector('.destaques');
  const painel = document.getElementById('painel');
  if (!grade || !painel) return;
  const corpo = document.getElementById('painel-corpo');
  const dentro = painel.querySelector('.painel-in');
  const cartaoPainel = painel.querySelector('.painel-card');
  const botoes = [...grade.querySelectorAll('.dest-seta')];
  const celular = window.matchMedia('(max-width: 620px)');
  const conteudos = {};
  let ativo = null;
  let abriuEm = 0;
  let vigia = null;

  // Botão de fechar dentro do painel
  const fecha = document.createElement('button');
  fecha.type = 'button';
  fecha.className = 'painel-fecha';
  fecha.setAttribute('aria-label', 'Fechar');
  fecha.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  cartaoPainel.appendChild(fecha);

  // Cópia da seção real (mesmo texto e mesma animação), criada na primeira vez que abre
  function conteudoDe(alvo) {
    if (conteudos[alvo]) return conteudos[alvo];
    const secao = document.getElementById(alvo);
    const origem = secao && secao.querySelector('.container');
    if (!origem) return null;
    const copia = origem.cloneNode(true);
    copia.className = 'painel-grid';
    copia.querySelectorAll('.reveal').forEach((e) => e.classList.remove('reveal'));
    copia.querySelectorAll('[id]').forEach((e) => { e.setAttribute('data-id', e.id); e.removeAttribute('id'); });
    copia.querySelectorAll('[aria-labelledby]').forEach((e) => e.removeAttribute('aria-labelledby'));
    copia.querySelectorAll('h2').forEach((h2) => {
      const h3 = document.createElement('h3');
      h3.className = 't-painel';
      h3.innerHTML = h2.innerHTML;
      h2.replaceWith(h3);
    });
    const caixa = document.createElement('div');
    caixa.className = 'painel-conteudo';
    caixa.hidden = true;
    caixa.dataset.alvo = alvo;
    caixa.appendChild(copia);
    corpo.appendChild(caixa);
    iniciarDemos(caixa);
    conteudos[alvo] = caixa;
    return caixa;
  }

  function marca(alvo) {
    botoes.forEach((b) => {
      const on = b.dataset.alvo === alvo;
      b.setAttribute('aria-expanded', String(on));
      b.closest('.dest').classList.toggle('ativo', on);
    });
  }

  function mostra(alvo) {
    Object.entries(conteudos).forEach(([k, el]) => { el.hidden = k !== alvo; });
    const el = conteudos[alvo];
    el.hidden = false;
    const demoWa = el.querySelector('.wa-demo');
    if (demoWa && demoWa.reinicia) demoWa.reinicia();
  }

  // A pontinha do painel aponta para o cartão aberto (só quando o painel fica abaixo de todos os cartões)
  function apontaSeta(btn) {
    if (celular.matches) return;
    const c = btn.closest('.dest').getBoundingClientRect();
    const p = painel.getBoundingClientRect();
    painel.style.setProperty('--seta-x', `${Math.round(c.left + c.width / 2 - p.left)}px`);
  }

  function posiciona(btn) {
    if (celular.matches) btn.closest('.dest').after(painel);
    else if (painel.previousElementSibling !== grade) grade.after(painel);
  }

  function rolaAte(btn) {
    const alvo = celular.matches ? btn.closest('.dest') : grade;
    alvo.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'start' });
  }

  function vigiaRolagem() {
    if (vigia) vigia.disconnect();
    vigia = new IntersectionObserver((itens) => {
      // Passou algum tempo desde que abriu e o painel saiu da tela: fecha sem animar (a rolagem continua normal)
      if (ativo && Date.now() - abriuEm > 900 && !itens[0].isIntersecting) fechar(true);
    }, { threshold: 0 });
    vigia.observe(painel);
  }

  function fechar(instantaneo) {
    if (ativo === null) return;
    if (instantaneo) {
      painel.classList.add('sem-anim');
      painel.classList.remove('aberto');
      void painel.offsetWidth;
      requestAnimationFrame(() => painel.classList.remove('sem-anim'));
    } else {
      painel.classList.remove('aberto');
    }
    painel.setAttribute('inert', '');
    ativo = null;
    marca(null);
    if (vigia) { vigia.disconnect(); vigia = null; }
  }

  function abrir(btn) {
    const alvo = btn.dataset.alvo;
    if (ativo === alvo) { fechar(false); return; }
    const caixa = conteudoDe(alvo);
    if (!caixa) return;
    const jaAberto = ativo !== null;

    if (jaAberto && celular.matches) fechar(true);      // no celular o painel muda de lugar
    const trocando = jaAberto && !celular.matches;
    const alturaAntes = trocando ? dentro.offsetHeight : 0;

    posiciona(btn);
    mostra(alvo);
    apontaSeta(btn);
    marca(alvo);
    ativo = alvo;
    abriuEm = Date.now();
    painel.removeAttribute('inert');

    if (trocando && !reduzMovimento) {
      // Troca de recurso com o painel aberto: a altura desliza do tamanho antigo para o novo
      const alturaDepois = dentro.offsetHeight;
      dentro.animate([{ height: `${alturaAntes}px` }, { height: `${alturaDepois}px` }],
        { duration: 500, easing: 'cubic-bezier(.22,1,.36,1)' });
    } else {
      painel.classList.add('aberto');
    }
    painel.classList.add('aberto');
    rolaAte(btn);
    setTimeout(() => { if (ativo === alvo) vigiaRolagem(); }, 1000);
  }

  botoes.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); abrir(b); }));
  // O cartão inteiro também abre (a seta é o botão para teclado e leitor de tela)
  grade.querySelectorAll('.dest').forEach((c) => c.addEventListener('click', () => {
    const b = c.querySelector('.dest-seta');
    if (b) abrir(b);
  }));
  fecha.addEventListener('click', () => { const b = botoes.find((x) => x.dataset.alvo === ativo); fechar(false); if (b) b.focus({ preventScroll: true }); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || ativo === null) return;
    const b = botoes.find((x) => x.dataset.alvo === ativo);
    fechar(false);
    if (b) b.focus({ preventScroll: true });
  });
  // Mudou de celular para computador (ou o contrário): fecha para não desalinhar
  celular.addEventListener('change', () => fechar(true));
  window.addEventListener('resize', () => { if (ativo && !celular.matches) { const b = botoes.find((x) => x.dataset.alvo === ativo); if (b) apontaSeta(b); } });
})();

// ── Atendimento: botão flutuante do e-mail (painel com atalhos; sem aviso automático) ──
(function atendimento() {
  const raiz = document.getElementById('lyra-chat');
  if (!raiz) return;
  const botao = document.getElementById('lc-botao');
  const painel = document.getElementById('lc-painel');
  const selo = document.getElementById('lc-selo');
  const fechaPainel = raiz.querySelector('.lc-x');
  function abre() {
    raiz.classList.add('aberto');
    painel.removeAttribute('inert');
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar atendimento');
    selo.hidden = true;
  }
  function fecha(devolveFoco) {
    raiz.classList.remove('aberto');
    painel.setAttribute('inert', '');
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Falar com o suporte por e-mail');
    if (devolveFoco) botao.focus({ preventScroll: true });
  }

  botao.addEventListener('click', () => (raiz.classList.contains('aberto') ? fecha(false) : abre()));
  fechaPainel.addEventListener('click', () => fecha(true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && raiz.classList.contains('aberto')) fecha(true); });
  // Toque fora do painel fecha (os links do painel continuam abrindo o e-mail)
  document.addEventListener('pointerdown', (e) => {
    if (raiz.classList.contains('aberto') && !raiz.contains(e.target)) fecha(false);
  });
})();

// Barra de rolagem flutuante: a nativa some (não ocupa espaço) e uma barrinha fina aparece por cima, só enquanto rola.
(function () {
  var raiz = document.documentElement, t, arrasto = null;
  var barra = document.createElement('div');
  barra.className = 'rolagem-flutuante';
  barra.setAttribute('aria-hidden', 'true');
  document.body.appendChild(barra);
  function atualizar() {
    var alto = raiz.clientHeight, total = raiz.scrollHeight;
    if (total <= alto + 1) { barra.style.display = 'none'; return; }
    var h = Math.max(36, alto * alto / total);
    barra.style.display = 'block';
    barra.style.height = h + 'px';
    barra.style.transform = 'translateY(' + (raiz.scrollTop / (total - alto)) * (alto - h - 8) + 'px)';
  }
  function mostrar() {
    atualizar();
    barra.classList.add('visivel');
    clearTimeout(t);
    t = setTimeout(function () { if (!arrasto) barra.classList.remove('visivel'); }, 900);
  }
  window.addEventListener('scroll', mostrar, { passive: true });
  window.addEventListener('resize', atualizar);
  barra.addEventListener('pointerdown', function (e) {
    arrasto = { y: e.clientY, topo: raiz.scrollTop };
    barra.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  barra.addEventListener('pointermove', function (e) {
    if (!arrasto) return;
    var alto = raiz.clientHeight, total = raiz.scrollHeight, h = barra.offsetHeight;
    raiz.scrollTop = arrasto.topo + (e.clientY - arrasto.y) * (total - alto) / (alto - h - 8);
  });
  function soltar() { arrasto = null; mostrar(); }
  barra.addEventListener('pointerup', soltar);
  barra.addEventListener('pointercancel', soltar);
})();

/* Planos: alterna entre mensal e anual. */
(function () {
  var secao = document.getElementById('planos');
  var botoes = document.querySelectorAll('.planos-troca button');
  if (!secao || !botoes.length) return;
  var todas = Array.prototype.slice.call(botoes);
  function mostrar(modo) {
    var troca = todas[0].parentNode;
    troca.setAttribute('data-ativo', modo);
    todas.forEach(function (o) {
      var on = o.getAttribute('data-plano') === modo;
      o.classList.toggle('on', on);
      o.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    secao.querySelectorAll('[data-modo]').forEach(function (el) {
      el.hidden = el.getAttribute('data-modo').split(' ').indexOf(modo) === -1;
    });
  }
  todas.forEach(function (b) { b.addEventListener('click', function () { secao.classList.add('planos-animar'); mostrar(b.getAttribute('data-plano')); }); });
  mostrar('anual'); // o anual aparece primeiro; o mensal fica a um toque
})();

/* Recursos (celular): pontinhos do carrossel acompanham o deslize e levam ao cartão ao tocar */
(function carrosselRecursos() {
  const trilho = document.querySelector('#recursos .cards');
  if (!trilho) return;
  const cartoes = Array.from(trilho.querySelectorAll('.card'));
  if (cartoes.length < 2) return;
  const pontos = document.createElement('div');
  pontos.className = 'carrossel-pontos';
  const botoes = cartoes.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Ir para o cartão ' + (i + 1) + ' de ' + cartoes.length);
    b.addEventListener('click', () => {
      const alvo = c.offsetLeft - (trilho.clientWidth - c.offsetWidth) / 2;
      trilho.scrollTo({ left: alvo, behavior: 'smooth' });
    });
    pontos.appendChild(b);
    return b;
  });
  trilho.after(pontos);
  // Setas (computador): andam um cartão por vez e ficam apagadas nas pontas
  const moldura = document.createElement('div');
  moldura.className = 'rec-wrap';
  trilho.before(moldura);
  moldura.appendChild(trilho);
  const seta = (cls, rotulo, d, passo) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rec-seta ' + cls;
    b.setAttribute('aria-label', rotulo);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
    b.addEventListener('click', () => trilho.scrollBy({ left: passo * (cartoes[0].offsetWidth + 20), behavior: 'smooth' }));
    moldura.appendChild(b);
    return b;
  };
  const ant = seta('rec-ant', 'Recursos anteriores', 'M15 5l-7 7 7 7', -1);
  const prox = seta('rec-prox', 'Próximos recursos', 'M9 5l7 7-7 7', 1);
  const pontas = () => {
    ant.disabled = trilho.scrollLeft < 4;
    prox.disabled = trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4;
  };
  const atualizar = () => {
    // Computador (vários cartões à vista): marca o primeiro visível; celular: o do meio
    const varios = cartoes[0].offsetWidth < trilho.clientWidth / 2;
    const ref = varios ? trilho.scrollLeft : trilho.scrollLeft + trilho.clientWidth / 2;
    let melhor = 0, dist = Infinity;
    cartoes.forEach((c, i) => {
      const d = Math.abs((varios ? c.offsetLeft : c.offsetLeft + c.offsetWidth / 2) - ref);
      if (d < dist) { dist = d; melhor = i; }
    });
    botoes.forEach((b, i) => b.classList.toggle('on', i === melhor));
    pontas();
  };
  trilho.addEventListener('scroll', () => requestAnimationFrame(atualizar), { passive: true });
  window.addEventListener('resize', atualizar);
  atualizar();
})();

/* Topo "em uso": encaixa telas reais do app no notebook e no celular da foto (perspectiva)
   e simula alguém usando: mouse no notebook, dedo no celular, cliques, toques e rolagem. */
(function topoEmUso() {
  var pc = document.querySelector('.hc-pc'), cel = document.querySelector('.hc-cel-app');
  if (!pc || !cel || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var quadro = pc.parentNode, LARG = 1672; // largura da foto original (cantos abaixo nessa escala)
  function resolver(A, b) {
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t;
      for (r = 0; r < n; r++) if (r !== c) { var f = M[r][c] / M[c][c]; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map(function (r, i) { return r[n] / r[i]; });
  }
  // cantos da tela na foto: sup. esq., sup. dir., inf. dir., inf. esq.
  var telas = [
    [pc, 1440, 884, [[785.63, 283.5], [1337.35, 283.5], [1307.37, 654.71], [746.14, 634.58]]],
    [cel, 390, 882, [[1389.04, 386.21], [1553.64, 386.77], [1524.52, 764.78], [1357.97, 754.22]]]
  ];
  function encaixar() {
    var esc = quadro.clientWidth / LARG; if (!esc) return;
    telas.forEach(function (t) {
      var W = t[1], H = t[2], Q = t[3], src = [[0, 0], [W, 0], [W, H], [0, H]], A = [], b = [];
      for (var i = 0; i < 4; i++) {
        var x = src[i][0], y = src[i][1], u = Q[i][0] * esc, v = Q[i][1] * esc;
        A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
        A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
      }
      var h = resolver(A, b);
      t[0].style.transform = 'matrix3d(' + [h[0], h[3], 0, h[6], h[1], h[4], 0, h[7], 0, 0, 1, 0, h[2], h[5], 0, 1].join(',') + ')';
      t[0].classList.add('pronto');
    });
  }
  encaixar();
  if ('ResizeObserver' in window) new ResizeObserver(encaixar).observe(quadro); else addEventListener('resize', encaixar);

  // Roteiro: lista de [espera em ms, ação]; roda em laço enquanto o topo está visível.
  function roteiro(passos) {
    var i = 0, relogio = null;
    return {
      ligar: function () { if (relogio) return; (function prox() { relogio = setTimeout(function () { passos[i][1](); i = (i + 1) % passos.length; prox(); }, passos[i][0]); })(); },
      desligar: function () { clearTimeout(relogio); relogio = null; }
    };
  }

  // Notebook: Financeiro (rola até o gráfico) → Agenda → Pacientes → Financeiro
  var cursor = pc.querySelector('.hc-pc-cursor'), clique = pc.querySelector('.hc-pc-clique');
  function mover(x, y) { cursor.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
  function clicar(x, y) {
    clique.style.left = x + 'px'; clique.style.top = y + 'px';
    clique.classList.remove('on'); void clique.offsetWidth; clique.classList.add('on');
  }
  mover(820, 560);
  var notebook = roteiro([
    [0, function () { pc.setAttribute('data-tela', 'fin'); pc.setAttribute('data-rolar', '0'); mover(820, 560); }],
    [1400, function () { mover(900, 640); pc.setAttribute('data-rolar', '1'); }],
    [1500, function () { mover(1045, 525); }],
    [2200, function () { mover(88, 104); }],
    [1200, function () { clicar(98, 112); }],
    [180, function () { pc.setAttribute('data-tela', 'agenda'); pc.setAttribute('data-rolar', '0'); }],
    [900, function () { mover(1005, 362); }],
    [2400, function () { mover(93, 151); }],
    [1200, function () { clicar(103, 159); }],
    [180, function () { pc.setAttribute('data-tela', 'pacientes'); }],
    [900, function () { mover(400, 300); }],
    [1500, function () { mover(380, 405); }],
    [1800, function () { mover(96, 196); }],
    [1200, function () { clicar(106, 204); }],
    [180, function () { pc.setAttribute('data-tela', 'fin'); }],
    [800, function () { mover(820, 560); }]
  ]);

  // Celular: conversa do WhatsApp (paciente confirma) → agenda (rola) → Pacientes → ficha → odontograma (marca o dente 17) → Financeiro (rola) → Agenda
  var dedo = cel.querySelector('.hc-cel-dedo'), pags = {};
  Array.prototype.forEach.call(cel.querySelectorAll('.hc-cel-pag'), function (p) { pags[p.getAttribute('data-p')] = p; });
  function rolar(nome, px, instante) {
    var img = pags[nome].querySelector('.hc-cel-rola img');
    if (instante) img.style.transition = 'none';
    img.style.transform = 'translateY(' + (-px) + 'px)';
    if (instante) { void img.offsetWidth; img.style.transition = ''; }
  }
  function abrir(nome) {
    for (var k in pags) pags[k].classList.toggle('on', k === nome);
  }
  function posDedo(x, y, ms) {
    dedo.style.transition = ms ? 'opacity .2s ease,transform .2s ease,left ' + ms + 'ms cubic-bezier(.3,.1,.2,1),top ' + ms + 'ms cubic-bezier(.3,.1,.2,1)' : 'opacity .2s ease,transform .2s ease';
    dedo.style.left = x + 'px'; dedo.style.top = y + 'px';
  }
  function tocar(x, y, depois) {
    posDedo(x, y); dedo.classList.add('on');
    setTimeout(function () { dedo.classList.remove('on'); if (depois) depois(); }, 260);
  }
  function arrastar(nome, x, y, px) {
    posDedo(x, y); dedo.classList.add('on');
    setTimeout(function () { posDedo(x, y - px, 1500); rolar(nome, px); }, 120);
    setTimeout(function () { dedo.classList.remove('on'); }, 1550);
  }
  var celular = roteiro([
    [0, function () { rolar('agenda', 0, true); rolar('fin', 0, true); pags.wa.setAttribute('data-passo', '0'); abrir('wa'); }],
    [1800, function () { pags.wa.setAttribute('data-passo', '1'); }],
    [1300, function () { pags.wa.setAttribute('data-passo', '2'); }],
    [3200, function () { abrir('agenda'); }],
    [1500, function () { arrastar('agenda', 200, 640, 216.7); }],
    [2900, function () { tocar(146, 806, function () { abrir('pac'); }); }],
    [1700, function () { tocar(133, 111, function () { abrir('ficha'); }); }],
    [1800, function () { tocar(117, 301, function () { abrir('odo0'); }); }],
    [2000, function () { tocar(62, 268, function () { abrir('odo1'); }); }],
    [1800, function () { tocar(120, 609, function () { abrir('odo2'); }); }],
    [2600, function () { tocar(28, 31, function () { abrir('ficha'); }); }],
    [1300, function () { tocar(243, 806, function () { abrir('fin'); }); }],
    [1500, function () { arrastar('fin', 200, 620, 183.3); }],
    [2900, function () { tocar(48, 806, function () { abrir('agenda'); rolar('agenda', 0, true); }); }],
    [1800, function () { rolar('fin', 0, true); }]
  ]);

  var visivel = true;
  function ligar() { if (visivel && !document.hidden) { notebook.ligar(); celular.ligar(); } }
  function desligar() { notebook.desligar(); celular.desligar(); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; if (visivel) ligar(); else desligar(); }).observe(quadro);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) desligar(); else ligar(); });
  setTimeout(ligar, 1600);
})();

/* Financeiro (computador): notebook e celular em 3D acompanham o mouse de leve */
(function financeiro3d() {
  var palco = document.querySelector('.fin-palco');
  if (!palco || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  var pedido = 0;
  palco.addEventListener('mousemove', function (e) {
    var r = palco.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
    cancelAnimationFrame(pedido);
    pedido = requestAnimationFrame(function () { palco.style.setProperty('--mx', x.toFixed(3)); palco.style.setProperty('--my', y.toFixed(3)); });
  });
  palco.addEventListener('mouseleave', function () { palco.style.setProperty('--mx', '0'); palco.style.setProperty('--my', '0'); });
})();

/* Celular: marca quando o topo verde saiu da tela (o CSS mostra o "Testar grátis" do cabeçalho só a partir daí) */
(function botaoDoTopo() {
  var topo = document.querySelector('.hero'), raiz = document.documentElement;
  if (!topo || !('IntersectionObserver' in window)) { raiz.classList.add('passou-topo'); return; }
  var alturaCab = function () { var c = document.querySelector('.site-header, header'); return c ? c.offsetHeight : 64; };
  new IntersectionObserver(function (e) { raiz.classList.toggle('passou-topo', !e[0].isIntersecting); },
    { rootMargin: '-' + alturaCab() + 'px 0px 0px 0px' }).observe(topo);
})();

/* Celular: o botão fixo dos planos aparece enquanto os cartões de plano estão na tela */
(function botaoFixoDosPlanos() {
  var grade = document.querySelector('.planos-grade'), raiz = document.documentElement;
  if (!grade || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (e) { raiz.classList.toggle('ver-planos', e[0].isIntersecting); }, { rootMargin: '0px 0px -30% 0px' }).observe(grade);
})();

/* Fale com a equipe: monta a mensagem e abre o WhatsApp do Lyra. Nada é gravado nem enviado pelo site. */
(function falarComEquipe() {
  var form = document.getElementById('contato-form');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var texto = 'Olá! Sou ' + String(d.get('nome')).trim() + ' e quero conhecer o Lyra Dental.\nDentistas: ' + d.get('dentistas') + '.\nHoje uso: ' + d.get('hoje') + '.';
    location.href = 'https://wa.me/' + LYRA_CONFIG.whatsapp + '?text=' + encodeURIComponent(texto);
  });
})();

/* Celular: a lista de cada plano abre e fecha com um toque */
document.querySelectorAll('.plano-ver').forEach(function (b) {
  b.addEventListener('click', function () {
    b.setAttribute('aria-expanded', b.closest('.plano-card').classList.toggle('aberto') ? 'true' : 'false');
  });
});
