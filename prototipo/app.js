'use strict';
{
  const TAMANHO = 7776, MIN = 3, MAX = 12, SIMBOLOS = '!@#$%&*?';
  const CORES = ['#a82420', '#1d4f8c', '#15703a', '#2b2b2b', '#8a5200', '#7a2a6b'];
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

  function linha(i, ordem, animar) {
    const li = el('div', 'linha'), dados = el('div', 'dados');
    const codigo = lista[st.picks[i]].code;
    let ultimo = 0;
    [...codigo].forEach((c, k) => {
      const vaga = el('div', 'vaga'), dado = el('div', 'dado'), n = Number(c), r = solto(-13, 13);
      vaga.style.setProperty('--r', r + 'deg');
      vaga.style.setProperty('--x', solto(-1, 1) + 'px');
      vaga.style.setProperty('--y', solto(-4, 4) + 'px');
      for (let p = 0; p < 9; p++) dado.append(el('i'));
      cara(dado, n);
      vaga.append(dado);
      dados.append(vaga);
      if (animar) ultimo = Math.max(ultimo, joga(vaga, dado, n, r, ordem * Math.min(90, 540 / st.n) + k * 25 + solto(0, 60)));
    });
    const cola = fita(CORES[i % CORES.length]);
    if (animar) {
      cola.classList.add('saindo');
      cola.style.setProperty('--sai', ultimo + 'ms');
    }
    li.append(dados, cola);
    return li;
  }

  // o dado vem da mão (embaixo), bate na mesa, quica duas vezes e assenta
  function joga(vaga, dado, n, r, espera) {
    const vez = rodada, dura = solto(620, 800), x = solto(60, 260), y = solto(260, 420), giro = solto(400, 800);
    const t = (dx, dy, g) => `translate(${dx}px, ${dy}px) rotate(${r - g}deg)`;
    dado.animate([
      { transform: t(x, y, giro), opacity: 0, easing: 'cubic-bezier(.2,.5,.6,1)' },
      { transform: t(x * .4, y * .1 - 50, giro * .4), opacity: 1, offset: .32, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: t(x * .12, 0, 90), offset: .55, easing: 'cubic-bezier(.15,.7,.4,1)' },
      { transform: t(x * .05, -13, 40), offset: .7, easing: 'cubic-bezier(.6,.1,.85,.5)' },
      { transform: t(0, 0, 10), offset: .84, easing: 'cubic-bezier(.15,.7,.4,1)' },
      { transform: t(0, -4, 4), offset: .92, easing: 'cubic-bezier(.6,.1,.85,.5)' },
      { transform: t(0, 0, 0) },
    ], { duration: dura, delay: espera, fill: 'backwards' });
    vaga.classList.add('voando');
    vaga.style.setProperty('--cai', espera + dura * .5 + 'ms');
    // troca de cara no ar e para na sorteada antes de assentar
    cara(dado, 1 + Math.floor(solto(0, 6)));
    for (let q = 1; q <= 5; q++) {
      setTimeout(() => { if (vez === rodada) cara(dado, q === 5 ? n : 1 + Math.floor(solto(0, 6))); }, espera + dura * .16 * q);
    }
    return espera + dura;
  }

  function jogar() {
    rodada++;
    st.picks = Array.from({ length: st.n }, () => randInt(TAMANHO));
    extras();
    $('mesa').replaceChildren(...st.picks.map((_, i) => linha(i, i, !parado.matches)));
    escreve();
  }

  function muda(n) {
    n = Math.max(MIN, Math.min(MAX, n));
    if (n === st.n) return;
    st.n = n;
    while (st.picks.length > n) { st.picks.pop(); $('mesa').lastChild.remove(); }
    while (st.picks.length < n) {
      st.picks.push(randInt(TAMANHO));
      $('mesa').append(linha(st.picks.length - 1, 0, !parado.matches));
    }
    if (st.digit.at >= n || st.symbol.at >= n) extras();
    escreve();
  }

  // só os textos: mexer numa opção não joga os dados de novo
  function escreve() {
    [...$('mesa').children].forEach((li, i) => {
      li.querySelector('.fita').replaceChildren(palavra(i), ...(i < st.n - 1 ? [el('em', '', sep())] : []));
    });
    $('lida').textContent = senha();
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
    $('rolls').addEventListener('input', procura);
    jogar();
  }
  abre();
}
