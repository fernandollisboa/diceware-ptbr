'use strict';

const LIST_SIZE = 7776;
const MIN_WORDS = 3;
const MAX_WORDS = 12;
const SYMBOLS = '!@#$%&*?';

const $ = (id) => document.getElementById(id);
const els = {
  phrase: $('phrase'), gen: $('gen'), copy: $('copy'), copyLabel: $('copy-label'),
  bits: $('bits'), meter: $('meter-fill'), count: $('count'), minus: $('minus'), plus: $('plus'),
  caps: $('caps'), digit: $('digit'), symbol: $('symbol'), codes: $('codes'), rolls: $('rolls'), lookup: $('lookup'),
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

function display(i, opt) {
  let w = words[state.picks[i]].word;
  if (opt.caps) w = w[0].toUpperCase() + w.slice(1);
  if (opt.digit && state.digit.at === i) w += state.digit.value;
  if (opt.symbol && state.symbol.at === i) w += state.symbol.value;
  return w;
}

function phraseText() {
  const opt = options();
  return state.picks.map((_, i) => display(i, opt)).join(opt.sep);
}

function wordNode(text, code, extraClass) {
  const span = document.createElement('span');
  span.className = 'word' + (extraClass ? ' ' + extraClass : '');
  const b = document.createElement('b');
  b.textContent = text;
  const small = document.createElement('small');
  small.textContent = code;
  span.append(b, small);
  return span;
}

function render() {
  const opt = options();
  const frag = document.createDocumentFragment();
  state.picks.forEach((idx, i) => {
    if (i > 0) {
      const s = document.createElement('span');
      s.className = 'sep';
      s.textContent = opt.sep;
      s.setAttribute('aria-hidden', 'true');
      frag.append(s);
    }
    frag.append(wordNode(display(i, opt), words[idx].code));
  });
  els.phrase.replaceChildren(frag);
  els.phrase.classList.toggle('hide-codes', !els.codes.checked);
  els.phrase.setAttribute('aria-label', phraseText());

  els.count.textContent = state.count;
  els.minus.disabled = state.count <= MIN_WORDS;
  els.plus.disabled = state.count >= MAX_WORDS;
  renderStrength(opt);
  resetCopy();
}

const fmt1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const fmt0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

function combos(bits) {
  // 2^bits em notação científica: "2,2 × 10²³"
  const log10 = bits * Math.log10(2);
  const exp = Math.floor(log10);
  const mant = Math.pow(10, log10 - exp);
  if (exp < 6) return fmt0.format(Math.round(Math.pow(2, bits)));
  const sup = String(exp).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  return `${fmt1.format(mant)} × 10${sup}`;
}

function renderStrength(opt) {
  let bits = state.count * Math.log2(LIST_SIZE);
  if (opt.digit) bits += Math.log2(10 * state.count);
  if (opt.symbol) bits += Math.log2(SYMBOLS.length * state.count);
  let label, color;
  if (bits < 50) { label = 'fraca'; color = 'var(--weak)'; }
  else if (bits < 64) { label = 'razoável para contas comuns'; color = 'var(--ok)'; }
  else if (bits < 77) { label = 'boa'; color = 'var(--good)'; }
  else { label = 'forte, serve como senha mestra'; color = 'var(--good)'; }
  els.meter.style.width = Math.min(100, (bits / 100) * 100) + '%';
  els.meter.style.backgroundColor = color;
  els.bits.innerHTML = '';
  const strong = document.createElement('strong');
  strong.textContent = `${fmt1.format(bits)} bits`;
  els.bits.append(strong, ` · ${label} · ${combos(bits)} combinações`);
}

let copyTimer;
function resetCopy() {
  clearTimeout(copyTimer);
  els.copy.classList.remove('done');
  els.copyLabel.textContent = 'Copiar';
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
  els.copyLabel.textContent = 'Copiado';
  clearTimeout(copyTimer);
  copyTimer = setTimeout(resetCopy, 1800);
}

function lookup() {
  const digits = els.rolls.value.replace(/\D/g, '');
  const frag = document.createDocumentFragment();
  for (let i = 0; i < digits.length; i += 5) {
    const code = digits.slice(i, i + 5);
    if (code.length < 5) {
      frag.append(wordNode('…', code));
    } else if (byCode.has(code)) {
      frag.append(wordNode(byCode.get(code), code));
    } else {
      frag.append(wordNode('só 1 a 6', code, 'bad'));
    }
  }
  els.lookup.replaceChildren(frag);
}

async function load() {
  try {
    const res = await fetch('diceware-ptbr.txt');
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
    els.phrase.textContent = `Não consegui carregar a lista (${err.message}). Recarregue a página.`;
    return;
  }

  els.gen.disabled = false;
  els.copy.disabled = false;
  els.gen.addEventListener('click', generate);
  els.copy.addEventListener('click', copy);
  els.minus.addEventListener('click', () => resize(state.count - 1));
  els.plus.addEventListener('click', () => resize(state.count + 1));
  document.querySelectorAll('input[name="sep"], #caps, #digit, #symbol, #codes')
    .forEach((el) => el.addEventListener('change', render));
  els.rolls.addEventListener('input', lookup);
  generate();
}

load();
