'use strict';

const LIST_SIZE = 7776;
const MIN_WORDS = 3;
const MAX_WORDS = 12;
const SYMBOLS = '!@#$%&*?';

const $ = (id) => document.getElementById(id);
const els = {
  phrase: $('phrase'), codes: $('codes'), gen: $('gen'), copy: $('copy'),
  bits: $('bits'), verdict: $('verdict'), count: $('count'), minus: $('minus'), plus: $('plus'),
  caps: $('caps'), digit: $('digit'), symbol: $('symbol'), showcodes: $('showcodes'),
  rolls: $('rolls'), lookup: $('lookup'),
};

let words = [];      // [{ code, word }] na ordem da lista
let byCode = new Map();
const state = { picks: [], count: 6, digit: null, symbol: null };

// Inteiro uniforme em [0, n) com crypto.getRandomValues (rejeição evita viés de módulo).
function randInt(n) {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % n;
}

// número e símbolo grudam no fim de uma palavra sorteada
function rollExtras() {
  const n = state.picks.length;
  state.digit = { at: randInt(n), value: String(randInt(10)) };
  state.symbol = { at: randInt(n), value: SYMBOLS[randInt(SYMBOLS.length)] };
}

function generate() {
  state.picks = Array.from({ length: state.count }, () => randInt(LIST_SIZE));
  rollExtras();
  render();
}

function resize(next) {
  next = Math.max(MIN_WORDS, Math.min(MAX_WORDS, next));
  if (next === state.count) return;
  while (state.picks.length < next) state.picks.push(randInt(LIST_SIZE));
  state.picks.length = next;
  state.count = next;
  if (state.digit.at >= next || state.symbol.at >= next) rollExtras();
  render();
}

function options() {
  return {
    sep: document.querySelector('input[name="sep"]:checked').value,
    caps: els.caps.checked,
    digit: els.digit.checked,
    symbol: els.symbol.checked,
  };
}

// [palavra, extras] de cada posição, já com maiúscula/número/símbolo
function parts(i, opt) {
  let w = words[state.picks[i]].word;
  if (opt.caps) w = w[0].toUpperCase() + w.slice(1);
  let extra = '';
  if (opt.digit && state.digit.at === i) extra += state.digit.value;
  if (opt.symbol && state.symbol.at === i) extra += state.symbol.value;
  return [w, extra];
}

function phraseText() {
  const opt = options();
  return state.picks.map((_, i) => parts(i, opt).join('')).join(opt.sep);
}

function span(cls, text) {
  const s = document.createElement('span');
  if (cls) s.className = cls;
  s.textContent = text;
  return s;
}

function row(label, value, cls) {
  const r = document.createElement('div');
  r.className = 'row' + (cls ? ' ' + cls : '');
  r.append(span('l', label), span('d', ''), span('v', value));
  return r;
}

function render() {
  const opt = options();

  const frag = document.createDocumentFragment();
  state.picks.forEach((_, i) => {
    if (i > 0) {
      frag.append(span('s', opt.sep), document.createElement('wbr'));
    }
    const [w, extra] = parts(i, opt);
    frag.append(w);
    if (extra) frag.append(span('x', extra));
  });
  els.phrase.replaceChildren(frag);
  els.phrase.setAttribute('aria-label', phraseText());

  els.codes.replaceChildren(...state.picks.map((idx) => row(words[idx].code, words[idx].word)));
  els.codes.classList.toggle('hidden', !els.showcodes.checked);

  els.count.textContent = state.count;
  els.minus.disabled = state.count <= MIN_WORDS;
  els.plus.disabled = state.count >= MAX_WORDS;
  renderStrength(opt);
  resetCopy();
}

const fmt1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function renderStrength(opt) {
  const n = state.count;
  let bits = n * Math.log2(LIST_SIZE);
  if (opt.digit) bits += Math.log2(10 * n);
  if (opt.symbol) bits += Math.log2(SYMBOLS.length * n);
  let cls, verdict;
  if (bits < 50) { cls = 'weak'; verdict = 'fraca, use mais palavras'; }
  else if (bits < 64) { cls = 'ok'; verdict = 'ok pra conta comum'; }
  else if (bits < 77) { cls = 'good'; verdict = 'boa'; }
  else { cls = 'good'; verdict = 'forte, serve pra senha mestra'; }
  els.bits.textContent = `${fmt1.format(bits)} bits`;
  els.bits.className = 'v ' + cls;
  els.verdict.textContent = verdict;
}

let copyTimer;
function resetCopy() {
  clearTimeout(copyTimer);
  els.copy.classList.remove('done');
  els.copy.textContent = 'copiar';
}

async function copy() {
  const text = phraseText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  els.copy.classList.add('done');
  els.copy.textContent = 'copiado!';
  clearTimeout(copyTimer);
  copyTimer = setTimeout(resetCopy, 1800);
}

function lookup() {
  const digits = els.rolls.value.replace(/\D/g, '');
  const out = [];
  for (let i = 0; i < digits.length; i += 5) {
    const code = digits.slice(i, i + 5);
    if (code.length < 5) out.push(row(code, '…'));
    else if (byCode.has(code)) out.push(row(code, byCode.get(code)));
    else out.push(row(code, 'só 1 a 6', 'bad'));
  }
  els.lookup.replaceChildren(...out);
}

async function load() {
  try {
    const res = await fetch('diceware-ptbr.txt', { cache: 'force-cache' });
    if (!res.ok) throw new Error(res.status);
    const text = await res.text();
    words = text.trim().split('\n').map((line) => {
      const [code, word] = line.split('\t');
      return { code, word };
    });
    if (words.length !== LIST_SIZE || words.some((w) => !/^[1-6]{5}$/.test(w.code) || !w.word)) {
      throw new Error('lista inválida');
    }
    byCode = new Map(words.map((w) => [w.code, w.word]));
  } catch (err) {
    els.phrase.textContent = `não consegui carregar a lista (${err.message}). recarregue a página.`;
    return;
  }

  els.gen.disabled = false;
  els.copy.disabled = false;
  els.gen.addEventListener('click', generate);
  els.copy.addEventListener('click', copy);
  els.minus.addEventListener('click', () => resize(state.count - 1));
  els.plus.addEventListener('click', () => resize(state.count + 1));
  document.querySelectorAll('input[name="sep"], #caps, #digit, #symbol, #showcodes')
    .forEach((el) => el.addEventListener('change', render));
  els.rolls.addEventListener('input', lookup);
  generate();
}

load();
