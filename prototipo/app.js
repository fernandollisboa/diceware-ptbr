'use strict';
{
  const TAMANHO = 7776, MIN = 3, MAX = 12, SIMBOLOS = '!@#$%&*?';
  const CORES = ['#a82420', '#1d4f8c', '#2b2b2b'];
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

  // cada jeito diz quando o dado sai (espera), quanto dura, em que ponto encosta na mesa (pousa) e o caminho.
  // d: k = posição na linha, i = linha, cx/cy = distância até o meio da mesa, larg/alt = tamanho da mesa
  // t(dx, dy, giro, escala) termina sempre em t(0, 0, 0): parado no lugar
  const SOBE = 'cubic-bezier(.15,.7,.4,1)', DESCE = 'cubic-bezier(.6,.1,.85,.5)';
  const JEITOS = {
    // vem da mão, bate na mesa, quica duas vezes e assenta
    arremesso(d, t) {
      const x = solto(60, 260), y = solto(260, 420), g = solto(400, 800);
      return {
        espera: d.i * Math.min(35, 210 / st.n) + d.k * 12 + solto(0, 30), dura: solto(380, 480), pousa: .5,
        quadros: [
          { transform: t(x, y, g), opacity: 0, easing: 'cubic-bezier(.2,.5,.6,1)' },
          { transform: t(x * .4, y * .1 - 50, g * .4), opacity: 1, offset: .32, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { transform: t(x * .12, 0, 90), offset: .55, easing: SOBE },
          { transform: t(x * .05, -13, 40), offset: .7, easing: DESCE },
          { transform: t(0, 0, 10), offset: .84, easing: SOBE },
          { transform: t(0, -4, 4), offset: .92, easing: DESCE },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // todos juntos na mão, chacoalham no meio da mesa e se espalham
    chacoalha(d, t) {
      const x = d.cx + solto(-34, 34), y = d.cy + solto(-28, 28), g = solto(120, 400);
      const treme = [1, -1, 1, -1, 1].map((l, q) => ({
        transform: t(x + l * 22 + solto(-6, 6), y + (q % 2 ? -16 : 10) + solto(-6, 6), g + l * solto(20, 90)),
        offset: .1 + q * .1, easing: 'ease-in-out',
      }));
      return {
        espera: solto(0, 40), dura: solto(760, 840), pousa: .8,
        quadros: [
          { transform: t(x, y, g), opacity: 0 }, { ...treme[0], opacity: 1 }, ...treme.slice(1),
          { transform: t(0, 0, 25), offset: .82, easing: SOBE },
          { transform: t(0, -7, 8), offset: .91, easing: DESCE },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // cai de cima da mesa, vindo na direção de quem olha, e dá um baque
    queda(d, t) {
      const g = solto(-160, 160);
      return {
        espera: solto(0, 260), dura: solto(360, 440), pousa: .4,
        quadros: [
          { transform: t(solto(-20, 20), -60, g, 3.2), opacity: 0, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { opacity: 1, offset: .25 },
          { transform: t(0, 0, g * .15, .9), offset: .5, easing: SOBE },
          { transform: t(0, -5, g * .06, 1.18), offset: .72, easing: DESCE },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // cada linha entra rolando pela direita, rente à mesa, e vai perdendo força
    rolando(d, t) {
      return {
        espera: d.i * Math.min(45, 270 / st.n) + d.k * 40, dura: solto(500, 560), pousa: .6,
        quadros: [
          { transform: t(d.larg, 0, -720), opacity: 0, easing: 'cubic-bezier(.15,.6,.3,1)' },
          { opacity: 1, offset: .12 },
          { transform: t(-3, 0, 12), offset: .88, easing: 'ease-out' },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // não sai do lugar: as caras vão trocando e param uma coluna de cada vez
    roleta(d, t) {
      return {
        espera: 0, dura: 260 + d.k * 90 + d.i * Math.min(20, 120 / st.n), pousa: 0, trocas: 5 + d.k * 2,
        quadros: [
          { transform: t(0, 0, 0) },
          { transform: t(0, 0, 0), offset: .8, easing: SOBE },
          { transform: t(0, -8, 0, 1.12), offset: .9, easing: DESCE },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // o copo chacoalha no meio da mesa, vira e despeja
    copo(d, t) {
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
    },
    // chacoalha, mas a mão solta uma linha de cada vez: o resto continua tremendo
    suspense(d, t) {
      const solta = 300 + d.i * Math.min(110, 660 / st.n), dura = solta + 300, g = solto(120, 300);
      const x = d.cx + solto(-30, 30), y = d.cy + solto(-24, 24), passos = Math.round(solta / 75);
      return {
        espera: d.k * 10, dura, pousa: (solta + 200) / dura, trocas: passos + 2, para: (solta + 220) / dura,
        quadros: [
          { transform: t(x, y, g), opacity: 0 },
          ...Array.from({ length: passos }, (_, q) => ({
            transform: t(x + (q % 2 ? -18 : 18) + solto(-5, 5), y + solto(-14, 14), g + solto(-60, 60)),
            opacity: 1, offset: (q + 1) / passos * solta / dura, easing: 'ease-in-out',
          })),
          { transform: t(0, 0, 20), offset: (solta + 210) / dura, easing: SOBE },
          { transform: t(0, -6, 6), offset: (solta + 255) / dura, easing: DESCE },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // caem espalhados pela mesa toda, param, e aí deslizam cada um pro seu lugar
    arruma(d, t) {
      const x = d.cx + solto(-.42, .42) * d.larg, y = d.cy + solto(-.42, .42) * d.alt, g = solto(-170, 170);
      return {
        espera: solto(0, 60), dura: 1000 + d.i * Math.min(20, 120 / st.n), pousa: .85, trocas: 4, para: .34,
        quadros: [
          { transform: t(x + solto(20, 90), y + solto(120, 220), g + 400), opacity: 0, easing: 'cubic-bezier(.2,.5,.6,1)' },
          { opacity: 1, offset: .08 },
          { transform: t(x, y, g + 30), offset: .26, easing: SOBE },
          { transform: t(x, y - 9, g + 10), offset: .32, easing: DESCE },
          { transform: t(x, y, g), offset: .38 },
          { transform: t(x, y, g), offset: .58, easing: 'cubic-bezier(.6,0,.2,1)' },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // giram no lugar feito pião, perdem força, bambeiam e tombam
    piao(d, t) {
      const g = (d.k % 2 ? -1 : 1) * solto(1300, 1700);
      return {
        espera: solto(0, 60), dura: solto(620, 900), pousa: 0, trocas: 7, para: .7,
        quadros: [
          { transform: t(0, 0, g, 1.15), easing: 'cubic-bezier(.1,.5,.4,1)' },
          { transform: t(0, 0, -16, 1.08), offset: .76, easing: 'ease-in-out' },
          { transform: t(0, 0, 10, 1.03), offset: .88, easing: 'ease-in-out' },
          { transform: t(0, 0, 0) },
        ],
      };
    },
    // uma onda na diagonal vira os dados um por um, feito dominó
    domino(d, t) {
      const vira = (l) => t(0, l ? 0 : -6, 0) + ` scaleX(${l})`;
      return {
        espera: (d.k + d.i * Math.min(1, 6 / st.n)) * 45, dura: 360, pousa: 0, trocas: 3, para: .75,
        quadros: [
          { transform: vira(1), easing: 'ease-in' }, { transform: vira(0), offset: .25, easing: 'ease-out' },
          { transform: vira(1), offset: .5, easing: 'ease-in' }, { transform: vira(0), offset: .75, easing: 'ease-out' },
          { transform: vira(1) },
        ],
      };
    },
  };

  // o copo em si, por cima dos dados
  function mexeCopo() {
    const copo = $('copo'), mesa = $('mesa'), t = (x, y, g) => `translate(${x}px, ${y}px) rotate(${g}deg)`;
    copo.style.left = mesa.offsetLeft + mesa.offsetWidth / 2 + 'px';
    copo.style.top = mesa.offsetTop + mesa.offsetHeight / 2 + 'px';
    copo.animate([
      { transform: t(0, 40, 0), opacity: 0 }, { transform: t(16, -8, 14), opacity: 1, offset: .1 },
      { transform: t(-16, 6, -14), offset: .19 }, { transform: t(16, -8, 14), offset: .28 },
      { transform: t(-14, 4, -12), offset: .37 }, { transform: t(6, -6, 10), offset: .43, easing: 'ease-in' },
      { transform: t(4, 0, -105), opacity: 1, offset: .53 }, { transform: t(10, -4, -112), opacity: 1, offset: .75, easing: 'ease-in' },
      { transform: t(90, -20, -80), opacity: 0 },
    ], { duration: 1000 });
  }

  // anima linhas que já estão na mesa; as caras certas já estão nelas, então o fim é sempre o sorteado
  function anima(linhas) {
    if (parado.matches) return;
    const nome = document.querySelector('input[name="jeito"]:checked').value, jeito = JEITOS[nome];
    $('copo').getAnimations().forEach((a) => a.cancel());
    if (nome === 'copo') mexeCopo();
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
        const { espera, dura, pousa, quadros, trocas = 5, para = .8 } = jeito({
          i, k, larg: mesa.width, alt: mesa.height,
          cx: mesa.left + mesa.width / 2 - m.left - m.width / 2,
          cy: mesa.top + mesa.height / 2 - m.top - m.height / 2,
        }, t);
        dado.animate(quadros, { duration: dura, delay: espera, fill: 'backwards' });
        vaga.classList.add('voando');
        vaga.style.setProperty('--cai', espera + dura * pousa + 'ms');
        // troca de cara no caminho e para na sorteada antes de assentar
        cara(dado, 1 + Math.floor(solto(0, 6)));
        for (let q = 1; q <= trocas; q++) {
          setTimeout(() => { if (vez === rodada) cara(dado, q === trocas ? n : 1 + Math.floor(solto(0, 6))); }, espera + dura * para * q / trocas);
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
  }

  function muda(n) {
    n = Math.max(MIN, Math.min(MAX, n));
    if (n === st.n) return;
    st.n = n;
    while (st.picks.length > n) { st.picks.pop(); $('mesa').lastChild.remove(); }
    const novas = [];
    while (st.picks.length < n) {
      st.picks.push(randInt(TAMANHO));
      novas.push(linha(st.picks.length - 1));
      $('mesa').append(novas.at(-1));
    }
    if (st.digit.at >= n || st.symbol.at >= n) extras();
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
    $('fichas').replaceChildren(...st.picks.map(() => {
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
      const res = await fetch(document.documentElement.dataset.lista);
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
    $('jogar').disabled = $('copiar').disabled = false;
    $('jogar').addEventListener('click', jogar);
    $('copiar').addEventListener('click', copiar);
    $('menos').addEventListener('click', () => muda(st.n - 1));
    $('mais').addEventListener('click', () => muda(st.n + 1));
    document.querySelectorAll('.ajustes input').forEach((e) => e.addEventListener('change', escreve));
    document.querySelectorAll('.jeitos input').forEach((e) => e.addEventListener('change', jogar));
    $('rolls').addEventListener('input', procura);
    jogar();
  }
  abre();
}
