'use strict';
{
  const TAMANHO = 7776, MIN = 3, MAX = 12, SIMBOLOS = '!@#$%&*?';
  const CORES = ['#a82420', '#1d4f8c', '#15703a'];
  const PONTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const $ = (id) => document.getElementById(id);
  const parado = matchMedia('(prefers-reduced-motion: reduce)');

  let lista = [], porCodigo = new Map(), rodada = 0;
  const st = { picks: [], n: 6, digit: null, symbol: null };

  // o sorteio de verdade: inteiro uniforme com crypto, por rejeição (igual ao app.js do site)
  function randInt(n) {
    const limite = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do { crypto.getRandomValues(buf); } while (buf[0] >= limite);
    return buf[0] % n;
  }
  // só enfeite (ângulos, tempos e as caras do dado no ar): não entra na senha
  const solto = (a, b) => a + Math.random() * (b - a);

  function extras() {
    st.digit = { at: randInt(st.n), value: String(randInt(10)) };
    st.symbol = { at: randInt(st.n), value: SIMBOLOS[randInt(SIMBOLOS.length)] };
  }

  const sep = () => document.querySelector('input[name="sep"]:checked').value;
  function palavra(i) {
    let w = lista[st.picks[i]].word;
    if ($('caps').checked) w = w[0].toUpperCase() + w.slice(1);
    if ($('digit').checked && st.digit.at === i) w += st.digit.value;
    if ($('symbol').checked && st.symbol.at === i) w += st.symbol.value;
    return w;
  }
  const senha = () => st.picks.map((_, i) => palavra(i)).join(sep());

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto) e.textContent = texto;
    return e;
  }

  function cara(dado, n) {
    dado.classList.toggle('um', n === 1);
    [...dado.children].forEach((p, i) => p.classList.toggle('on', PONTOS[n].includes(i)));
  }

  function fita(cor) {
    const cola = el('div', 'cola'), f = el('span', 'fita');
    cola.style.setProperty('--r', solto(-2, 2) + 'deg');
    f.style.setProperty('--cor', cor);
    cola.append(f);
    return cola;
  }

  function linha(i) {
    const li = el('div', 'linha'), dados = el('div', 'dados');
    const codigo = lista[st.picks[i]].code;
    [...codigo].forEach((c) => {
      const vaga = el('div', 'vaga'), dado = el('div', 'dado'), r = solto(-13, 13);
      vaga.style.setProperty('--r', r + 'deg');
      vaga.style.setProperty('--x', solto(-1, 1) + 'px');
      vaga.style.setProperty('--y', solto(-4, 4) + 'px');
      for (let p = 0; p < 9; p++) dado.append(el('i'));
      cara(dado, Number(c));
      vaga.append(dado);
      dados.append(vaga);
    });
    li.append(dados, fita(CORES[i % CORES.length]));
    return li;
  }

  const SOBE = 'cubic-bezier(.15,.7,.4,1)', DESCE = 'cubic-bezier(.6,.1,.85,.5)';
  // o caminho de um dado: sai da boca do copo, bate na mesa, quica e assenta.
  // i = linha, cx/cy = distância até o meio da mesa; t(dx, dy, giro, escala) termina parado no lugar
  function despeja(d, t) {
    const x = d.cx - 46 + solto(-8, 8), y = d.cy + solto(-14, 14), g = solto(200, 520);
    return {
      espera: 470 + d.i * Math.min(12, 72 / st.n) + solto(0, 70), dura: solto(440, 520), pousa: .55,
      quadros: [
        { transform: t(x, y, g, .7), opacity: 0, easing: 'cubic-bezier(.2,.6,.5,1)' },
        { opacity: 1, offset: .08 },
        { transform: t(0, 0, 60), offset: .6, easing: SOBE },
        { transform: t(0, -9, 20), offset: .78, easing: DESCE },
        { transform: t(0, 0, 0) },
      ],
    };
  }

  // um copo diferente do anterior a cada jogada (enfeite: não entra na senha)
  function trocaCopo() {
    const antes = $('copo').querySelector('.vez'), outros = [...$('copo').children].filter((c) => c !== antes);
    const vez = outros[Math.floor(solto(0, outros.length))];
    if (antes) antes.classList.remove('vez');
    vez.classList.add('vez');
    return vez;
  }

  // o copo entra, chacoalha, vira e sai; os dados desenhados dentro dele somem quando os de verdade caem
  function mexeCopo() {
    const copo = $('copo'), mesa = $('mesa'), t = (x, y, g) => `translate(${x}px, ${y}px) rotate(${g}deg)`;
    // na primeira jogada é o copo que estava esperando que joga, saindo de onde ele está
    const esperava = copo.classList.contains('esperando');
    const comeco = esperava ? { transform: getComputedStyle(copo).transform, opacity: 1 } : { transform: t(0, 40, 0), opacity: 0 };
    copo.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    const vez = esperava ? copo.querySelector('.vez') : trocaCopo();
    copo.style.left = mesa.offsetLeft + mesa.offsetWidth / 2 + 'px';
    copo.style.top = mesa.offsetTop + mesa.offsetHeight / 2 + 'px';
    copo.animate([
      comeco, { transform: t(16, -8, 14), opacity: 1, offset: .1 },
      { transform: t(-16, 6, -14), offset: .19 }, { transform: t(16, -8, 14), offset: .28 },
      { transform: t(-14, 4, -12), offset: .37 }, { transform: t(6, -6, 10), offset: .43, easing: 'ease-in' },
      { transform: t(4, 0, -105), opacity: 1, offset: .53 }, { transform: t(10, -4, -112), opacity: 1, offset: .75, easing: 'ease-in' },
      { transform: t(90, -20, -80), opacity: 0 },
    ], { duration: 1000 });
    vez.querySelector('.dentro').animate([{ opacity: 1 }, { opacity: 1, offset: .49 }, { opacity: 0, offset: .53 }, { opacity: 0 }], { duration: 1000 });
  }

  // anima linhas que já estão na mesa; as caras certas já estão nelas, então o fim é sempre o sorteado
  function anima(linhas) {
    if (parado.matches) return;
    mexeCopo();
    const mesa = $('mesa').getBoundingClientRect(), vez = rodada;
    const medidas = linhas.map((li) => [...li.querySelectorAll('.vaga')].map((v) => v.getBoundingClientRect()));
    let fim = 0;
    linhas.forEach((li, i) => {
      const codigo = lista[st.picks[[...$('mesa').children].indexOf(li)]].code;
      let ultimo = 0;
      li.querySelectorAll('.vaga').forEach((vaga, k) => {
        const dado = vaga.firstChild, m = medidas[i][k], n = Number(codigo[k]);
        const r = parseFloat(vaga.style.getPropertyValue('--r'));
        const t = (dx, dy, g, e = 1) => `translate(${dx}px, ${dy}px) rotate(${r - g}deg) scale(${e})`;
        const { espera, dura, pousa, quadros } = despeja({
          i,
          cx: mesa.left + mesa.width / 2 - m.left - m.width / 2,
          cy: mesa.top + mesa.height / 2 - m.top - m.height / 2,
        }, t);
        dado.animate(quadros, { duration: dura, delay: espera, fill: 'backwards' });
        vaga.classList.add('voando');
        vaga.style.setProperty('--cai', espera + dura * pousa + 'ms');
        // troca de cara no caminho e para na sorteada antes de assentar
        cara(dado, 1 + Math.floor(solto(0, 6)));
        for (let q = 1; q <= 5; q++) {
          setTimeout(() => { if (vez === rodada) cara(dado, q === 5 ? n : 1 + Math.floor(solto(0, 6))); }, espera + dura * .16 * q);
        }
        ultimo = Math.max(ultimo, espera + dura);
      });
      const cola = li.querySelector('.cola');
      cola.classList.add('saindo');
      cola.style.setProperty('--sai', ultimo + 'ms');
      fim = Math.max(fim, ultimo + 160);
    });
    // a senha inteira só aparece depois da última fitinha
    const lida = $('lida');
    lida.classList.remove('chegando');
    void lida.offsetWidth;
    lida.style.setProperty('--fim', fim + 'ms');
    lida.classList.add('chegando');
  }

  function jogar() {
    rodada++;
    st.picks = Array.from({ length: st.n }, () => randInt(TAMANHO));
    extras();
    $('mesa').replaceChildren(...st.picks.map((_, i) => linha(i)));
    escreve();
    anima([...$('mesa').children]);
    if (!$('convite').hidden) recebe();
  }

  // antes da primeira jogada não tem senha nenhuma: só o copo, esperando o toque
  function convida() {
    trocaCopo();
    $('copo').classList.add('esperando');
    $('convite').hidden = false;
  }
  function recebe() {
    const focado = document.activeElement === $('convite');
    $('copo').classList.remove('esperando');
    $('convite').hidden = true;
    $('jogar').textContent = 'gerar outra';
    $('copiar').disabled = false;
    if (focado) $('jogar').focus({ preventScroll: true }); // o convite sumiu: quem usa teclado segue daqui
  }

  function muda(n) {
    n = Math.max(MIN, Math.min(MAX, n));
    if (n === st.n) return;
    st.n = n;
    if (!st.picks.length) { // ainda não jogou: só muda quantas palavras vão sair
      $('mesa').parentNode.style.setProperty('--n', n);
      escreve();
      return;
    }
    while (st.picks.length > n) { st.picks.pop(); $('mesa').lastChild.remove(); }
    const novas = [];
    while (st.picks.length < n) {
      st.picks.push(randInt(TAMANHO));
      novas.push(linha(st.picks.length - 1));
      $('mesa').append(novas.at(-1));
    }
    extras(); // o lugar do número e do símbolo tem que poder ser qualquer uma das n palavras, senão a conta de bits mente
    escreve();
    if (novas.length) anima(novas);
  }

  // só os textos: mexer numa opção não joga os dados de novo
  function escreve() {
    [...$('mesa').children].forEach((li, i) => {
      li.querySelector('.fita').textContent = palavra(i);
    });
    // <wbr> deixa quebrar a linha depois do separador sem entrar na senha
    $('lida').replaceChildren(...st.picks.flatMap((_, i) => i ? [sep(), el('wbr'), palavra(i)] : [palavra(i)]));
    $('conta').textContent = st.n + ' palavras';
    $('menos').disabled = st.n <= MIN;
    $('mais').disabled = st.n >= MAX;
    // com as opções fechadas, o título conta o que está ligado
    const ligadas = [...document.querySelectorAll('.mais input:checked')].filter((e) => e.value !== '-')
      .map((e) => e.nextElementSibling.textContent.toLowerCase());
    $('ligadas').textContent = ligadas.length ? '· ' + ligadas.join(', ') : '';
    forca();
    descopia();
  }

  const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  function forca() {
    let bits = st.n * Math.log2(TAMANHO);
    if ($('digit').checked) bits += Math.log2(10 * st.n);
    if ($('symbol').checked) bits += Math.log2(SIMBOLOS.length * st.n);
    const [frase, uso, cor] =
      bits < 50 ? ['fraquinha, hein', 'põe mais uma palavra', '#b3221f'] :
      bits < 64 ? ['dá pro gasto', 'contas comuns', '#a86400'] :
      bits < 77 ? ['boa', 'quase tudo', '#15703a'] :
      ['nem a NASA', 'serve de senha mestra', '#15703a'];
    $('forca').replaceChildren(el('b', '', frase), `${fmt.format(bits)} bits · ${uso}`);
    $('fichas').replaceChildren(...Array.from({ length: st.n }, () => {
      const f = el('span', 'ficha');
      f.style.setProperty('--f', cor);
      return f;
    }));
  }

  let relogio;
  function descopia() { clearTimeout(relogio); $('copiar').textContent = 'copiar'; }
  async function copiar() {
    let ok = true;
    try { await navigator.clipboard.writeText(senha()); } catch {
      const ta = el('textarea');
      ta.value = senha();
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta);
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    }
    descopia();
    $('copiar').textContent = ok ? 'copiada!' : 'não deu';
    relogio = setTimeout(descopia, 1800);
  }

  // separa os números de cinco em cinco sozinho e deixa o cursor no mesmo dígito
  function mascara(e) {
    const campo = $('rolls'), so = (t) => t.replace(/\D/g, '');
    const antes = so(campo.value.slice(0, campo.selectionStart)).length;
    const novo = so(campo.value).replace(/(\d{5})(?=\d)/g, '$1 ');
    if (novo !== campo.value) {
      campo.value = novo;
      let pos = antes + Math.max(0, Math.ceil(antes / 5) - 1);
      if (e.inputType === 'deleteContentForward' && novo[pos] === ' ') pos++; // senão o Delete empaca no espaço
      campo.setSelectionRange(pos, pos);
    }
    procura();
  }

  function procura() {
    const d = $('rolls').value.replace(/\D/g, ''), achadas = [];
    for (let i = 0; i < d.length; i += 5) {
      const c = d.slice(i, i + 5), falta = c.length < 5, w = porCodigo.get(c);
      const f = fita(w ? CORES[(i / 5) % CORES.length] : '#5b5148');
      f.firstChild.textContent = falta ? c + '…' : w || c + ': só de 1 a 6';
      achadas.push(f);
    }
    $('achadas').replaceChildren(...achadas);
  }

  async function abre() {
    try {
      const res = await fetch('diceware-ptbr.txt');
      if (!res.ok) throw new Error(res.status);
      lista = (await res.text()).trim().split('\n').map((l) => {
        const [code, word] = l.split('\t');
        return { code, word };
      });
      if (lista.length !== TAMANHO || lista.some((w) => !/^[1-6]{5}$/.test(w.code) || !w.word)) throw new Error('lista inválida');
    } catch (e) {
      $('erro').hidden = false;
      $('erro').textContent = `Não consegui carregar a lista (${e.message}). Recarregue a página.`;
      return;
    }
    porCodigo = new Map(lista.map((w) => [w.code, w.word]));
    $('jogar').disabled = false;
    $('jogar').addEventListener('click', jogar);
    $('convite').addEventListener('click', jogar);
    $('copiar').addEventListener('click', copiar);
    $('menos').addEventListener('click', () => muda(st.n - 1));
    $('mais').addEventListener('click', () => muda(st.n + 1));
    document.querySelectorAll('.ajustes input').forEach((e) => e.addEventListener('change', escreve));
    $('rolls').addEventListener('input', mascara);
    // ao fechar, larga o campo: em navegador que não tira o foco sozinho, o teclado do celular ficava aberto
    document.querySelector('.casa summary').addEventListener('click', () => $('rolls').blur());
    escreve();
    convida();
  }
  abre();

  // a fichinha do rodapé vem rolando da beirada esquerda da tela até o lugar dela
  function rolaFicha() {
    const f = $('fichinha');
    f.classList.remove('escondida');
    if (parado.matches) return;
    f.getAnimations().forEach((a) => a.cancel());
    const r = f.getBoundingClientRect(), longe = r.right + 10;
    const giro = (longe / (Math.PI * r.width)) * 360; // o quanto uma roda desse tamanho gira nessa distância
    const em = (x) => `translateX(${x}px) rotate(${(x / longe) * giro}deg)`;
    f.animate([
      { transform: em(-longe), easing: 'cubic-bezier(.25, .6, .4, 1)' },
      { transform: em(9), offset: .8, easing: 'ease-in-out' },
      { transform: em(-3), offset: .92, easing: 'ease-in-out' },
      { transform: em(0) },
    ], { duration: 1100 + longe });
  }
  $('fichinha').addEventListener('click', rolaFicha);
  if (!parado.matches) {
    $('fichinha').classList.add('escondida');
    new IntersectionObserver(([v], olho) => {
      if (!v.isIntersecting) return;
      olho.disconnect();
      rolaFicha();
    }, { threshold: 1 }).observe($('fichinha'));
  }
}
